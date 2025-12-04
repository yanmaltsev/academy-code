const express = require('express');
const { getCoursesByTypes, getCoursesByPosition, getCourseWithLessons, assignCourseToUsers, getCourseWithProgress, getCourseActivity, getCourseProgressStats } = require('../controllers/courseController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/types', authenticateToken, getCoursesByTypes);
router.get('/position/:positionId', authenticateToken, getCoursesByPosition);
router.get('/:courseId/lessons', authenticateToken, getCourseWithLessons);
router.post('/assign', authenticateToken, assignCourseToUsers);
router.get('/:courseId/with-progress', authenticateToken, getCourseWithProgress);
router.get('/:courseId/activity', authenticateToken, getCourseActivity);
router.get('/:courseId/progress-stats', authenticateToken, getCourseProgressStats);

module.exports = router;