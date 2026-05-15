const express = require('express');
const { getLesson, recordLessonProgress, getFile, getLessons, getLectures } = require('../controllers/lessonController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, getLessons);
router.get('/lectures/:lessonId', authenticateToken, getLectures);
router.get('/files/:fileId', authenticateToken, getFile);
router.get('/:lessonId', authenticateToken, getLesson);
router.post('/:lessonId/progress', authenticateToken, recordLessonProgress);

module.exports = router;