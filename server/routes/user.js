const express = require('express');
const { getUserProfile, updateUserProfile, getUserProgress } = require('../controllers/userController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/profile', authenticateToken, getUserProfile);
router.put('/profile', authenticateToken, updateUserProfile);
router.get('/progress', authenticateToken, getUserProgress);

module.exports = router;