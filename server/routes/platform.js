const express = require('express');
const { sendFeedback, getPages, getAvtokratiyaCounts, getLatestContent, getTags } = require('../controllers/platformController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.post('/feedback', authenticateToken, sendFeedback);
router.get('/pages', authenticateToken, getPages);
router.get('/tags', authenticateToken, getTags);
router.get('/avtokratiya/counts', authenticateToken, getAvtokratiyaCounts);
router.get('/avtokratiya/latest', authenticateToken, getLatestContent);

module.exports = router;