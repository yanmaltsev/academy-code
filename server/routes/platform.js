const express = require('express');
const { sendFeedback, getPages } = require('../controllers/platformController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.post('/feedback', authenticateToken, sendFeedback);
router.get('/pages', authenticateToken, getPages);

module.exports = router;