const express = require('express');
const { getCourses, getCoursesByPosition, getCourseWithLessons, assignCourseToUsers, getCourseWithProgress, getCourseActivity, getCourseProgressStats, getAdditionalMaterials, getFile } = require('../controllers/courseController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, getCourses);
router.get('/position/:positionId', authenticateToken, getCoursesByPosition);
router.get('/:courseId/lessons', authenticateToken, getCourseWithLessons);
router.post('/assign', authenticateToken, assignCourseToUsers);
router.get('/:courseId/with-progress', authenticateToken, getCourseWithProgress);
router.get('/:courseId/activity', authenticateToken, getCourseActivity);
router.get('/:courseId/progress-stats', authenticateToken, getCourseProgressStats);
router.get('/:courseId/additional-materials', authenticateToken, getAdditionalMaterials);
router.get('/files/:fileId', authenticateToken, getFile);

module.exports = router;