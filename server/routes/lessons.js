const express = require('express');
const { getLesson, recordLessonProgress, getFile } = require('../controllers/lessonController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/:lessonId', authenticateToken, getLesson);
router.get('/files/:fileId', authenticateToken, getFile);
router.post('/:lessonId/progress', authenticateToken, recordLessonProgress);

module.exports = router;