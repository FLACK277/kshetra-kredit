const express = require('express');
const { body } = require('express-validator');
const {
  createLoanRequest,
  getMarketplaceLoans,
  getLoanById,
  fundLoan,
  repayLoan
} = require('../controllers/loanController');
const { authMiddleware, requireRole } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');

const router = express.Router();

const createLoanValidation = [
  body('amount')
    .isFloat({ min: 2000, max: 100000 })
    .withMessage('Loan amount must be between ₹2,000 and ₹1,00,000'),
  body('purpose')
    .trim()
    .notEmpty()
    .withMessage('Loan purpose is required')
    .isLength({ min: 10, max: 500 })
    .withMessage('Loan purpose must be between 10 and 500 characters'),
  body('repaymentTerm')
    .isInt({ min: 1, max: 36 })
    .withMessage('Repayment term must be between 1 and 36 months')
];

const fundLoanValidation = [
  body('amount')
    .isFloat({ min: 100 })
    .withMessage('Minimum funding slice is ₹100')
];

const repayLoanValidation = [
  body('amount')
    .isFloat({ gt: 0 })
    .withMessage('Repayment amount must be greater than zero'),
  body('dueDate')
    .optional()
    .isISO8601()
    .withMessage('dueDate must be a valid ISO-8601 date')
];

router.get('/', getMarketplaceLoans);
router.get('/:id', getLoanById);
router.post(
  '/',
  authMiddleware,
  requireRole(['BORROWER']),
  createLoanValidation,
  validate,
  createLoanRequest
);
router.post(
  '/:id/fund',
  authMiddleware,
  requireRole(['LENDER']),
  fundLoanValidation,
  validate,
  fundLoan
);
router.post(
  '/:id/repay',
  authMiddleware,
  requireRole(['BORROWER']),
  repayLoanValidation,
  validate,
  repayLoan
);

module.exports = router;
