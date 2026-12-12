const mongoose = require('mongoose');

const fundingSchema = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: [true, 'Funding amount is required'],
      min: [100, 'Minimum funding slice is ₹100']
    },
    lender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    loanRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LoanRequest',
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

module.exports = mongoose.model('Funding', fundingSchema);
