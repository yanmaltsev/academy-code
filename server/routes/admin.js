const express = require('express');
const jwt = require('jsonwebtoken');
const { getUsersCount,
        getFeedback,
        getCompanyCount,
        getEducationCount,
        // Типы бизнеса
        getCarBusinessTypes,
        addBusinessType,
        editBusinessType,
        deleteBusinessType, 
        // Должности
        getPositions, 
        addPosition,
        editPosition,
        deletePosition,
        getHashtags,
        addHashtag,
        deleteHashtag,
        editHashtag, } = require('../controllers/adminController');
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
// Типы бизнеса
router.get('/businessTypes', authenticateAdmin, getCarBusinessTypes);
router.post('/businessTypes', authenticateAdmin, addBusinessType);
router.put('/businessTypes', authenticateAdmin, editBusinessType);
router.delete('/businessTypes', authenticateAdmin, deleteBusinessType);
// Должности
router.get('/positions', authenticateAdmin, getPositions);
router.post('/positions', authenticateAdmin, addPosition);
router.put('/positions', authenticateAdmin, editPosition);
router.delete('/positions', authenticateAdmin, deletePosition);
// Хештеги
router.get('/hashtags', authenticateAdmin, getHashtags);
router.post('/hashtags', authenticateAdmin, addHashtag);
router.put('/hashtags', authenticateAdmin, editHashtag);
router.delete('/hashtags', authenticateAdmin, deleteHashtag);

module.exports = router;