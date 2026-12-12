const express = require('express');
const {
  getMyLoans,
  getMyInvestments,
  getDashboardStats
} = require('../controllers/dashboardController');
const { authMiddleware, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authMiddleware);

router.get('/my-loans', requireRole(['BORROWER']), getMyLoans);
router.get('/my-investments', requireRole(['LENDER']), getMyInvestments);
router.get('/stats', getDashboardStats);

module.exports = router;
