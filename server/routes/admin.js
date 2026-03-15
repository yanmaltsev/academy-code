const express = require('express');
const jwt = require('jsonwebtoken');
const { getUsersCount, getFeedback, getCompanyCount, getEducationCount, getCompanies } = require('../controllers/adminController');
const { authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

router.post('/login', (req, res) => {
    const { password } = req.body;

    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminPassword) {
        return res.status(500).json({
            success: false,
            message: 'Пароль администратора не настроен на сервере',
        });
    }

    if (password !== adminPassword) {
        return res.status(401).json({
            success: false,
            message: 'Неверный пароль администратора',
        });
    }

    const token = jwt.sign(
        { role: 'admin' },
        process.env.JWT_SECRET,
        { expiresIn: '48h' }
    );

    res.json({
        success: true,
        token,
    });
});

router.get('/usersCount', authenticateAdmin, getUsersCount);
router.get('/getFeedback', authenticateAdmin, getFeedback);
router.get('/companyCount', authenticateAdmin, getCompanyCount);
router.get('/educationCount', authenticateAdmin, getEducationCount);
router.get('/getCompanies', authenticateAdmin, getCompanies);

module.exports = router;