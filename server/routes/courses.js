const express = require('express');
const { getCourses, getCourseWithLessons, assignCourseToUsers, getCourseWithProgress, getCourseActivity, getCourseProgressStats, getAdditionalMaterials, getFile, getTypesBusiness } = require('../controllers/courseController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/types-business', authenticateToken, getTypesBusiness);
router.post('/assign', authenticateToken, assignCourseToUsers);
router.get('/position', authenticateToken, getCourses);
router.get('/files/:fileId', authenticateToken, getFile);
router.get('/:courseId/lessons', authenticateToken, getCourseWithLessons);
router.get('/:courseId/with-progress', authenticateToken, getCourseWithProgress);
router.get('/:courseId/activity', authenticateToken, getCourseActivity);
router.get('/:courseId/progress-stats', authenticateToken, getCourseProgressStats);
router.get('/:courseId/additional-materials', authenticateToken, getAdditionalMaterials);

module.exports = router;