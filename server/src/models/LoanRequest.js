const mongoose = require('mongoose');

const loanRequestSchema = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: [true, 'Loan amount is required'],
      min: [2000, 'Minimum loan amount is ₹2,000'],
      max: [100000, 'Maximum loan amount is ₹1,00,000']
    },
    purpose: {
      type: String,
      required: [true, 'Loan purpose is required'],
      trim: true,
      minlength: [10, 'Purpose must be at least 10 characters'],
      maxlength: [500, 'Purpose must be at most 500 characters']
    },
    repaymentTerm: {
      type: Number,
      required: [true, 'Repayment term is required'],
      min: [1, 'Minimum repayment term is 1 month'],
      max: [36, 'Maximum repayment term is 36 months']
    },
    interestRate: {
      type: Number,
      default: 8,
      min: [0, 'Interest rate cannot be negative'],
      max: [36, 'Interest rate cannot exceed 36%']
    },
    status: {
      type: String,
      enum: ['PENDING', 'FUNDING', 'FUNDED', 'REPAID'],
      default: 'PENDING',
      index: true
    },
    amountFunded: {
      type: Number,
      default: 0,
      min: 0
    },
    borrower: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    }
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.id = ret._id.toString();
        delete ret.__v;
        return ret;
      }
    }
  }
);

loanRequestSchema.virtual('fundings', {
  ref: 'Funding',
  localField: '_id',
  foreignField: 'loanRequest'
});

loanRequestSchema.virtual('repayments', {
  ref: 'Repayment',
  localField: '_id',
  foreignField: 'loanRequest'
});

module.exports = mongoose.model('LoanRequest', loanRequestSchema);
