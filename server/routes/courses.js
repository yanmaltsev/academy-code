const express = require('express');
const { getCourses,
    getCourseWithLessons,
    assignCourseToUsers,
    getCourseWithProgress,
    getCourseActivity,
    getAdditionalMaterials,
    getFile,
    getTypesBusiness,
    getCourseInfo,
    getCoursesAndLessonsStats } = require('../controllers/courseController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/types-business', authenticateToken, getTypesBusiness);
router.post('/assign', authenticateToken, assignCourseToUsers);
router.get('/position', authenticateToken, getCourses);
router.get('/courses-lessons-stats', authenticateToken, getCoursesAndLessonsStats);
router.get('/files/:fileId', authenticateToken, getFile);
router.get('/:courseId', authenticateToken, getCourseInfo);
router.get('/:courseId/lessons', authenticateToken, getCourseWithLessons);
router.get('/:courseId/with-progress', authenticateToken, getCourseWithProgress);
router.get('/:courseId/activity', authenticateToken, getCourseActivity);
router.get('/:courseId/additional-materials', authenticateToken, getAdditionalMaterials);

module.exports = router;