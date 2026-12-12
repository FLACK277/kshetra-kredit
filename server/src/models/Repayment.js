const mongoose = require('mongoose');

const repaymentSchema = new mongoose.Schema(
  {
    loanRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LoanRequest',
      required: true,
      index: true
    },
    borrower: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    installmentNumber: {
      type: Number,
      required: true,
      min: 1
    },
    amount: {
      type: Number,
      required: true,
      min: [0.01, 'Repayment amount must be greater than zero']
    },
    dueDate: {
      type: Date,
      required: true,
      index: true
    },
    paidAt: {
      type: Date,
      default: null
    },
    status: {
      type: String,
      enum: ['PENDING', 'PAID'],
      default: 'PENDING',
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

module.exports = mongoose.model('Repayment', repaymentSchema);
