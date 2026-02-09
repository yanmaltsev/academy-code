const express = require('express');
const multer = require('multer');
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
        removeFavoriteCourse } = require('../controllers/userController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Настройка Multer для временного хранения файлов
const upload = multer({ 
  dest: 'uploads/temp/',
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB
  },
  fileFilter: function (req, file, cb) {
    // Проверяем тип файла
    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Разрешены только изображения (JPEG, PNG, GIF)'), false);
    }
  }
});

router.get('/profile', authenticateToken, getUserProfile);
router.put('/profile', authenticateToken, upload.single('profilePhoto'), updateUserProfile);
router.get('/progress', authenticateToken, getUserProgress);
router.put('/subscription', updateSubscriptionDate);
router.get('/positions', authenticateToken, getPositions);
router.put('/check-telegram-chat', authenticateToken, checkTelegramChat);
router.get('/last-course', authenticateToken, getLastCourse);
router.get('/favorites', authenticateToken, getFavoriteCourses);
router.post('/favorites/:courseId', authenticateToken, addFavoriteCourse);
router.delete('/favorites/:courseId', authenticateToken, removeFavoriteCourse);
router.post('/password/request-change', authenticateToken, requestPasswordChange);
router.post('/password/confirm-change', authenticateToken, confirmPasswordChange);

module.exports = router;