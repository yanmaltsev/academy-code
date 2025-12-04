const express = require('express');
const { getLesson, recordLessonProgress } = require('../controllers/lessonController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/:lessonId', authenticateToken, getLesson);
router.post('/:lessonId/progress', authenticateToken, recordLessonProgress);

module.exports = router;