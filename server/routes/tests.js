const express = require('express');
const { getTest, submitTest } = require('../controllers/testController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/:lessonId', authenticateToken, getTest);
router.post('/:lessonId/submit', authenticateToken, submitTest);

module.exports = router;