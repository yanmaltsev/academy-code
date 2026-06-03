const express = require('express');
const { getUserProfile,
        updateUserProfile,
        getUserProgress,
        getLastCourse,
        getPositions,
        getFavoriteCourses,
        addFavoriteCourse,
        removeFavoriteCourse,
        getUserAccess,
        getUserStats,
        uploadAvatar,
        getFavoriteMaterials,
        addFavoriteMaterial,
        removeFavoriteMaterial,
        getFavoriteLessons,
        addFavoriteLesson,
        removeFavoriteLesson,
        updateUserOnboarding } = require('../controllers/userController');
const { authenticateToken } = require('../middleware/auth');
const multer = require('multer');

const storage = multer.memoryStorage();
const upload = multer({ 
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5 МБ
    }
});

const router = express.Router();

router.get('/profile', authenticateToken, getUserProfile);
router.put('/profile', authenticateToken, updateUserProfile);
router.get('/progress', authenticateToken, getUserProgress);
router.get('/positions', authenticateToken, getPositions);
router.get('/stats', authenticateToken, getUserStats);
router.get('/last-course', authenticateToken, getLastCourse);
router.get('/access', authenticateToken, getUserAccess);
router.put('/onboarding', authenticateToken, updateUserOnboarding);

// Маршруты для избранных материалов
router.get('/favorites/materials', authenticateToken, getFavoriteMaterials);
router.post('/favorites/materials/:materialId', authenticateToken, addFavoriteMaterial);
router.delete('/favorites/materials/:materialId', authenticateToken, removeFavoriteMaterial);

// Маршруты для избранных курсов
router.get('/favorites/courses', authenticateToken, getFavoriteCourses);
router.post('/favorites/courses/:courseId', authenticateToken, addFavoriteCourse);
router.delete('/favorites/courses/:courseId', authenticateToken, removeFavoriteCourse);

// Маршруты для избранных уроков
router.get('/favorites/lessons', authenticateToken, getFavoriteLessons);
router.post('/favorites/lessons/:lessonId', authenticateToken, addFavoriteLesson);
router.delete('/favorites/lessons/:lessonId', authenticateToken, removeFavoriteLesson);

router.post('/avatar', authenticateToken, upload.single('avatar'), uploadAvatar);

module.exports = router;