const express = require('express');
const { body } = require('express-validator');
const { sendMessage } = require('../controllers/chatbotController');
const validate = require('../middleware/validate');

const router = express.Router();

const chatbotValidation = [
  body('message')
    .trim()
    .notEmpty()
    .withMessage('Message cannot be empty')
    .isLength({ max: 1000 })
    .withMessage('Message must be under 1000 characters'),
  body('language')
    .optional()
    .isIn(['en', 'hi'])
    .withMessage('Language must be en or hi')
];

router.post('/message', chatbotValidation, validate, sendMessage);

module.exports = router;
