const express = require('express');
const { getMySchedule, payInstallment } = require('../controllers/repaymentController');
const { authMiddleware, requireRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authMiddleware, requireRole(['BORROWER']));

router.get('/my-schedule', getMySchedule);
router.post('/:id/pay', payInstallment);

module.exports = router;
