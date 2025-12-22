const express = require('express');
const { getUserProfile, updateUserProfile, getUserProgress, updateSubscriptionDate } = require('../controllers/userController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/profile', authenticateToken, getUserProfile);
router.put('/profile', authenticateToken, updateUserProfile);
router.get('/progress', authenticateToken, getUserProgress);
router.put('/subscription', updateSubscriptionDate);

module.exports = router;