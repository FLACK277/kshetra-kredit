const LoanRequest = require('../models/LoanRequest');
const Funding = require('../models/Funding');
const Repayment = require('../models/Repayment');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const getMyLoans = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 50);
  const { status } = req.query;

  const filter = { borrower: req.user._id };
  if (status && status !== 'ALL') {
    const allowed = ['PENDING', 'FUNDING', 'FUNDED', 'REPAID'];
    if (!allowed.includes(status)) {
      throw new AppError('Invalid status filter', 400);
    }
    filter.status = status;
  }

  const [loans, total] = await Promise.all([
    LoanRequest.find(filter)
      .populate('borrower', 'name creditScore trustScore')
      .populate({
        path: 'fundings',
        populate: { path: 'lender', select: 'name' }
      })
      .populate('repayments')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    LoanRequest.countDocuments(filter)
  ]);

  const loansWithMetrics = loans.map((loan) => {
    const loanObj = loan.toJSON();
    const repayments = loanObj.repayments || [];
    const totalRepaid = repayments
      .filter((r) => r.status === 'PAID')
      .reduce((sum, r) => sum + r.amount, 0);
    const totalScheduled = repayments.reduce((sum, r) => sum + r.amount, 0);
    const targetPayable = totalScheduled > 0 ? totalScheduled : loanObj.amount;

    return {
      ...loanObj,
      fundingProgress:
        loanObj.amount > 0
          ? Math.round((loanObj.amountFunded / loanObj.amount) * 10000) / 100
          : 0,
      totalRepaid: Math.round(totalRepaid * 100) / 100,
      remainingAmount: Math.max(Math.round((targetPayable - totalRepaid) * 100) / 100, 0)
    };
  });

  res.status(200).json({
    loans: loansWithMetrics,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 1
    }
  });
});

const getMyInvestments = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 50);

  const [investments, total] = await Promise.all([
    Funding.find({ lender: req.user._id })
      .populate({
        path: 'loanRequest',
        populate: [
          { path: 'borrower', select: 'name creditScore trustScore' },
          { path: 'repayments' }
        ]
      })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Funding.countDocuments({ lender: req.user._id })
  ]);

  const investmentsWithMetrics = investments
    .filter((inv) => inv.loanRequest)
    .map((inv) => {
      const invObj = inv.toJSON();
      const loan = invObj.loanRequest;
      const repayments = loan.repayments || [];
      const totalRepaid = repayments
        .filter((r) => r.status === 'PAID')
        .reduce((sum, r) => sum + r.amount, 0);

      const share = loan.amount > 0 ? invObj.amount / loan.amount : 0;
      const earnedFromRepayments = Math.round(totalRepaid * share * 100) / 100;
      const expectedInterest =
        Math.round(
          invObj.amount * ((loan.interestRate || 8) / 100) * (loan.repaymentTerm / 12) * 100
        ) / 100;

      return {
        ...invObj,
        loanRequest: {
          ...loan,
          fundingProgress:
            loan.amount > 0
              ? Math.round((loan.amountFunded / loan.amount) * 10000) / 100
              : 0,
          totalRepaid: Math.round(totalRepaid * 100) / 100
        },
        expectedReturn: expectedInterest,
        earnedReturn: earnedFromRepayments,
        returnPercentage:
          invObj.amount > 0
            ? Math.round((expectedInterest / invObj.amount) * 10000) / 100
            : 0
      };
    });

  res.status(200).json({
    investments: investmentsWithMetrics,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit) || 1
    }
  });
});

const getDashboardStats = asyncHandler(async (req, res) => {
  if (req.user.role === 'BORROWER') {
    const loans = await LoanRequest.find({ borrower: req.user._id });
    const loanIds = loans.map((l) => l._id);

    const repayments = await Repayment.find({ loanRequest: { $in: loanIds } });
    const totalBorrowed = loans.reduce((sum, l) => sum + l.amount, 0);
    const totalRepaid = repayments
      .filter((r) => r.status === 'PAID')
      .reduce((sum, r) => sum + r.amount, 0);
    const totalScheduled = repayments.reduce((sum, r) => sum + r.amount, 0);
    const fundedLoans = loans.filter((l) => l.status === 'FUNDED').length;
    const repaidLoans = loans.filter((l) => l.status === 'REPAID').length;
    const activeLoans = loans.filter((l) =>
      ['PENDING', 'FUNDING', 'FUNDED'].includes(l.status)
    ).length;

    const outstandingBase = totalScheduled > 0 ? totalScheduled : totalBorrowed;

    return res.status(200).json({
      totalLoans: loans.length,
      activeLoans,
      fundedLoans,
      repaidLoans,
      totalBorrowed: Math.round(totalBorrowed * 100) / 100,
      totalRepaid: Math.round(totalRepaid * 100) / 100,
      outstandingAmount: Math.max(Math.round((outstandingBase - totalRepaid) * 100) / 100, 0),
      creditScore: req.user.creditScore ?? 650,
      trustScore: req.user.trustScore ?? 70
    });
  }

  const fundings = await Funding.find({ lender: req.user._id }).populate({
    path: 'loanRequest',
    populate: { path: 'repayments' }
  });

  const validFundings = fundings.filter((f) => f.loanRequest);
  const totalInvested = validFundings.reduce((sum, f) => sum + f.amount, 0);
  const activeInvestments = validFundings.filter((f) =>
    ['PENDING', 'FUNDING', 'FUNDED'].includes(f.loanRequest.status)
  ).length;

  let totalReturns = 0;
  let expectedInterest = 0;
  for (const f of validFundings) {
    const loan = f.loanRequest;
    const share = loan.amount > 0 ? f.amount / loan.amount : 0;
    const paidOnLoan = (loan.repayments || [])
      .filter((r) => r.status === 'PAID')
      .reduce((sum, r) => sum + r.amount, 0);
    totalReturns += paidOnLoan * share;
    expectedInterest +=
      f.amount * ((loan.interestRate || 8) / 100) * (loan.repaymentTerm / 12);
  }

  return res.status(200).json({
    totalInvestments: validFundings.length,
    activeInvestments,
    totalInvested: Math.round(totalInvested * 100) / 100,
    totalReturns: Math.round(totalReturns * 100) / 100,
    expectedReturns: Math.round(expectedInterest * 100) / 100,
    netProfit: Math.round((totalReturns - totalInvested) * 100) / 100
  });
});

module.exports = {
  getMyLoans,
  getMyInvestments,
  getDashboardStats
};
