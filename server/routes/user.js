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
        uploadAvatar } = require('../controllers/userController');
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
router.get('/favorites', authenticateToken, getFavoriteCourses);
router.post('/favorites/:courseId', authenticateToken, addFavoriteCourse);
router.delete('/favorites/:courseId', authenticateToken, removeFavoriteCourse);
router.post('/avatar', authenticateToken, upload.single('avatar'), uploadAvatar);

module.exports = router;