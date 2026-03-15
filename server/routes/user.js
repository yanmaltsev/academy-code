const express = require('express');
const { getUserProfile,
        updateUserProfile,
        getUserProgress,
        updateSubscriptionDate,
        checkTelegramChat,
        requestPasswordChange,
        confirmPasswordChange,
        getLastCourse,
        getPositions,
        getFavoriteCourses,
        addFavoriteCourse,
        removeFavoriteCourse,
        getUserAccess,
        getUserStats } = require('../controllers/userController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/profile', authenticateToken, getUserProfile);
router.put('/profile', authenticateToken, updateUserProfile);
router.get('/progress', authenticateToken, getUserProgress);
router.put('/subscription', updateSubscriptionDate);
router.get('/positions', authenticateToken, getPositions);
router.get('/stats', authenticateToken, getUserStats);
router.put('/check-telegram-chat', authenticateToken, checkTelegramChat);
router.get('/last-course', authenticateToken, getLastCourse);
router.get('/access', authenticateToken, getUserAccess);
router.get('/favorites', authenticateToken, getFavoriteCourses);
router.post('/favorites/:courseId', authenticateToken, addFavoriteCourse);
router.delete('/favorites/:courseId', authenticateToken, removeFavoriteCourse);
router.post('/password/request-change', authenticateToken, requestPasswordChange);
router.post('/password/confirm-change', authenticateToken, confirmPasswordChange);

module.exports = router;