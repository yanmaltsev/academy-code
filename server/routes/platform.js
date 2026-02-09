const express = require('express');
const { sendFeedback } = require('../controllers/platformController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.post('/feedback', authenticateToken, sendFeedback);

module.exports = router;