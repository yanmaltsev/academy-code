const express = require('express');
const { authUser,
        registerUser,
        confirmEmail,
        resendConfirmation,
        registerUserViaBot,
        authenticateApiKey,
        forgotPassword,
        resetPassword,
        verifyResetToken } = require('../controllers/authController');

const router = express.Router();

// Авторизация
router.post('/login', authUser);
// Регистрация через сайт
router.post('/register', registerUser);
// Регистрация через бота
router.post('/bot/register', authenticateApiKey, registerUserViaBot);
router.get('/verify', authenticateApiKey, (req, res) => {
    res.status(200).json({ 
        success: true, 
        message: 'API ключ действителен',
        client: req.apiClient
    });
});

// Подтверждение почты
router.get('/confirm-email', confirmEmail);
router.post('/resend-confirmation', resendConfirmation);

// Забыли пароль
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/verify-reset-token', verifyResetToken);

module.exports = router;