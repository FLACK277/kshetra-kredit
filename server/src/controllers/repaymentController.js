const mongoose = require('mongoose');
const Repayment = require('../models/Repayment');
const LoanRequest = require('../models/LoanRequest');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const getMySchedule = asyncHandler(async (req, res) => {
  const repayments = await Repayment.find({ borrower: req.user._id })
    .populate('loanRequest', 'purpose amount repaymentTerm interestRate status')
    .sort({ dueDate: 1, installmentNumber: 1 });

  res.status(200).json({ repayments });
});

const payInstallment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid repayment ID format', 400);
  }

  const repayment = await Repayment.findById(id);
  if (!repayment) {
    throw new AppError('Repayment installment not found', 404);
  }

  if (repayment.borrower.toString() !== req.user._id.toString()) {
    throw new AppError('You are not authorized to pay this installment', 403);
  }

  if (repayment.status === 'PAID') {
    throw new AppError('This installment has already been paid', 400);
  }

  repayment.status = 'PAID';
  repayment.paidAt = new Date();
  await repayment.save();

  const remainingPending = await Repayment.countDocuments({
    loanRequest: repayment.loanRequest,
    status: 'PENDING'
  });

  let loanStatus = 'FUNDED';
  if (remainingPending === 0) {
    const updatedLoan = await LoanRequest.findByIdAndUpdate(
      repayment.loanRequest,
      { status: 'REPAID' },
      { new: true }
    );
    loanStatus = updatedLoan ? updatedLoan.status : 'REPAID';
  }

  const borrower = await User.findById(req.user._id);
  if (borrower) {
    borrower.trustScore = Math.min((borrower.trustScore || 70) + 1, 100);
    borrower.creditScore = Math.min((borrower.creditScore || 650) + 3, 850);
    await borrower.save();
  }

  res.status(200).json({
    message:
      loanStatus === 'REPAID'
        ? 'Final installment paid! Your loan is now fully repaid.'
        : 'Installment paid successfully',
    repayment,
    loanStatus
  });
});

module.exports = {
  getMySchedule,
  payInstallment
};
