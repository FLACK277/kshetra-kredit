const mongoose = require('mongoose');
const LoanRequest = require('../models/LoanRequest');
const Funding = require('../models/Funding');
const Repayment = require('../models/Repayment');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { generateRepaymentSchedule } = require('../utils/repaymentSchedule');

const createLoanRequest = asyncHandler(async (req, res) => {
  const { amount, purpose, repaymentTerm } = req.body;

  const created = await LoanRequest.create({
    amount: Number(amount),
    purpose: purpose.trim(),
    repaymentTerm: Number(repaymentTerm),
    borrower: req.user._id
  });

  const loanRequest = await LoanRequest.findById(created._id).populate(
    'borrower',
    'name email creditScore trustScore role'
  );

  res.status(201).json({
    message: 'Loan request created successfully',
    loanRequest
  });
});

const getMarketplaceLoans = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 50);
  const { status, search, sort = 'newest' } = req.query;

  const filter = {};
  if (status && status !== 'ALL') {
    const allowedStatuses = ['PENDING', 'FUNDING', 'FUNDED', 'REPAID'];
    if (!allowedStatuses.includes(status)) {
      throw new AppError('Invalid status filter', 400);
    }
    filter.status = status;
  } else if (!status) {
    filter.status = { $in: ['PENDING', 'FUNDING', 'FUNDED'] };
  }

  if (search && search.trim()) {
    const term = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(term, 'i');
    const matchingBorrowers = await User.find({ name: regex }).select('_id');
    const borrowerIds = matchingBorrowers.map((u) => u._id);
    filter.$or = [{ purpose: regex }, { borrower: { $in: borrowerIds } }];
  }

  let sortOption = { createdAt: -1 };
  if (sort === 'amount-high') sortOption = { amount: -1, createdAt: -1 };
  if (sort === 'amount-low') sortOption = { amount: 1, createdAt: -1 };

  const [rawLoans, total] = await Promise.all([
    LoanRequest.find(filter)
      .populate('borrower', 'name creditScore trustScore')
      .populate({
        path: 'fundings',
        populate: { path: 'lender', select: 'name' }
      })
      .sort(sortOption)
      .skip((page - 1) * limit)
      .limit(limit),
    LoanRequest.countDocuments(filter)
  ]);

  let loans = rawLoans;
  if (sort === 'trust-score') {
    loans = [...rawLoans].sort(
      (a, b) => (b.borrower?.trustScore || 0) - (a.borrower?.trustScore || 0)
    );
  }

  res.status(200).json({
    loans,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 1
    }
  });
});

const getLoanById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid loan ID format', 400);
  }

  const loan = await LoanRequest.findById(id)
    .populate('borrower', 'name creditScore trustScore')
    .populate({
      path: 'fundings',
      populate: { path: 'lender', select: 'name' }
    })
    .populate('repayments');

  if (!loan) {
    throw new AppError('Loan request not found', 404);
  }

  res.status(200).json({ loanRequest: loan });
});

const fundLoan = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const amount = Math.round(Number(req.body.amount) * 100) / 100;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid loan ID format', 400);
  }

  // Defense-in-depth: route validation enforces the ₹100 minimum slice;
  // repeat it here so the controller is safe if reused without that chain.
  if (!Number.isFinite(amount) || amount < 100) {
    throw new AppError('Minimum funding slice is ₹100', 400);
  }

  const existingLoan = await LoanRequest.findById(id);
  if (!existingLoan) {
    throw new AppError('Loan request not found', 404);
  }

  if (existingLoan.borrower.toString() === req.user._id.toString()) {
    throw new AppError('You cannot fund your own loan', 403);
  }

  if (!['PENDING', 'FUNDING'].includes(existingLoan.status)) {
    throw new AppError('Loan is no longer accepting funding', 400);
  }

  const remaining = Math.round((existingLoan.amount - existingLoan.amountFunded) * 100) / 100;
  if (amount > remaining) {
    throw new AppError(`Maximum funding amount is ₹${remaining}`, 400);
  }

  const updatedLoan = await LoanRequest.findOneAndUpdate(
    {
      _id: id,
      status: { $in: ['PENDING', 'FUNDING'] },
      $expr: { $lte: [{ $add: ['$amountFunded', amount] }, '$amount'] }
    },
    [
      {
        $set: {
          amountFunded: { $round: [{ $add: ['$amountFunded', amount] }, 2] },
          status: {
            $cond: [
              { $gte: [{ $add: ['$amountFunded', amount] }, '$amount'] },
              'FUNDED',
              'FUNDING'
            ]
          }
        }
      }
    ],
    { new: true }
  );

  if (!updatedLoan) {
    const latest = await LoanRequest.findById(id);
    const latestRemaining = latest ? Math.max(latest.amount - latest.amountFunded, 0) : 0;
    throw new AppError(
      latestRemaining > 0
        ? `Maximum funding amount is ₹${latestRemaining}`
        : 'Loan is no longer accepting funding',
      400
    );
  }

  const funding = await Funding.create({
    amount,
    lender: req.user._id,
    loanRequest: updatedLoan._id
  });

  let scheduleCreated = false;
  if (updatedLoan.status === 'FUNDED') {
    const existingCount = await Repayment.countDocuments({ loanRequest: updatedLoan._id });
    if (existingCount === 0) {
      const { installments } = generateRepaymentSchedule(updatedLoan);
      await Repayment.insertMany(installments);
      scheduleCreated = true;
    }
  }

  const populatedLoan = await LoanRequest.findById(updatedLoan._id)
    .populate('borrower', 'name creditScore trustScore')
    .populate({
      path: 'fundings',
      populate: { path: 'lender', select: 'name' }
    });

  res.status(200).json({
    message: 'Loan funded successfully',
    funding,
    loanRequest: populatedLoan,
    scheduleCreated
  });
});

const repayLoan = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const paymentAmount = Math.round(Number(req.body.amount) * 100) / 100;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid loan ID format', 400);
  }

  const loan = await LoanRequest.findById(id);
  if (!loan) {
    throw new AppError('Loan request not found', 404);
  }

  if (loan.borrower.toString() !== req.user._id.toString()) {
    throw new AppError('Only the borrower can repay this loan', 403);
  }

  if (loan.status !== 'FUNDED') {
    throw new AppError('Loan is not eligible for repayment', 400);
  }

  const existingRepayments = await Repayment.find({ loanRequest: loan._id }).sort({
    installmentNumber: 1,
    dueDate: 1
  });

  const pendingRepayments = existingRepayments.filter((r) => r.status === 'PENDING');
  const paidRepayments = existingRepayments.filter((r) => r.status === 'PAID');

  const totalScheduled = existingRepayments.reduce((sum, r) => sum + r.amount, 0);
  const totalAlreadyPaid = paidRepayments.reduce((sum, r) => sum + r.amount, 0);
  const targetTotal = totalScheduled > 0 ? totalScheduled : loan.amount;
  const outstandingAmount = Math.round((targetTotal - totalAlreadyPaid) * 100) / 100;

  if (outstandingAmount <= 0) {
    throw new AppError('Loan has already been fully repaid', 400);
  }

  if (paymentAmount > outstandingAmount) {
    throw new AppError(`Repayment exceeds outstanding balance of ₹${outstandingAmount}`, 400);
  }

  let createdOrUpdatedRepayment;
  if (pendingRepayments.length > 0) {
    let remainingToApply = paymentAmount;
    for (const installment of pendingRepayments) {
      if (remainingToApply <= 0) break;
      if (remainingToApply + 0.001 >= installment.amount) {
        installment.status = 'PAID';
        installment.paidAt = new Date();
        await installment.save();
        createdOrUpdatedRepayment = installment;
        remainingToApply = Math.round((remainingToApply - installment.amount) * 100) / 100;
      } else {
        // Split partial installment into a PAID record + reduced PENDING remainder
        const remainder = Math.round((installment.amount - remainingToApply) * 100) / 100;
        installment.amount = remainder;
        await installment.save();
        createdOrUpdatedRepayment = await Repayment.create({
          loanRequest: loan._id,
          borrower: loan.borrower,
          installmentNumber: installment.installmentNumber,
          amount: remainingToApply,
          dueDate: installment.dueDate,
          paidAt: new Date(),
          status: 'PAID'
        });
        remainingToApply = 0;
      }
    }
  } else {
    createdOrUpdatedRepayment = await Repayment.create({
      loanRequest: loan._id,
      borrower: loan.borrower,
      installmentNumber: paidRepayments.length + 1,
      amount: paymentAmount,
      dueDate: req.body.dueDate ? new Date(req.body.dueDate) : new Date(),
      paidAt: new Date(),
      status: 'PAID'
    });
  }

  const newTotalRepaid = Math.round((totalAlreadyPaid + paymentAmount) * 100) / 100;
  const newRemaining = Math.max(Math.round((targetTotal - newTotalRepaid) * 100) / 100, 0);

  if (newRemaining <= 0) {
    loan.status = 'REPAID';
    await loan.save();
  }

  // $max (not $min): scores only ever move up on a successful repayment.
  await User.findByIdAndUpdate(req.user._id, {
    $max: { trustScore: Math.min((req.user.trustScore || 70) + 1, 100) },
    $set: { creditScore: Math.min((req.user.creditScore || 650) + 3, 850) }
  });

  res.status(200).json({
    message: 'Loan repayment recorded successfully',
    repayment: createdOrUpdatedRepayment,
    loanRequest: loan,
    totalRepaid: newTotalRepaid,
    remainingAmount: newRemaining
  });
});

module.exports = {
  createLoanRequest,
  getMarketplaceLoans,
  getLoanById,
  fundLoan,
  repayLoan
};
