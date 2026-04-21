const express = require('express');
const jwt = require('jsonwebtoken');
const { 
    getUsersCount, 
    getCompanyCount, 
    getEducationCount, 
    getCompanies, 
    getEmployees,
    getQuestions,
    editQuestions
} = require('../controllers/adminMainController');
const { 
    getFeedback,
    changeFeedbackStatus,
    putFeedbackToArchive,
    removeFeedbackFromArchive,
} = require('../controllers/adminFeedbackController');
const { 
    getHashtags,
    addHashtag,
    deleteHashtag,
    editHashtag,
} = require('../controllers/adminHashtagController');
const { 
    getCarBusinessTypes,
    addBusinessType,
    editBusinessType,
    deleteBusinessType,
} = require('../controllers/adminBusinessController');
const { 
    getPositions, 
    addPosition,
    editPosition,
    deletePosition,
} = require('../controllers/adminPositionController');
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
router.get('/changeFeedbackStatus', authenticateAdmin, changeFeedbackStatus);
router.post('/putFeedbackToArchive', authenticateAdmin, putFeedbackToArchive);
router.post('/removeFeedbackFromArchive', authenticateAdmin, removeFeedbackFromArchive);
router.get('/companyCount', authenticateAdmin, getCompanyCount);
router.get('/educationCount', authenticateAdmin, getEducationCount);
router.get('/getCompanies', authenticateAdmin, getCompanies);
router.get('/getPositions', authenticateAdmin, getPositions);
router.post('/addPosition', authenticateAdmin, addPosition);
router.post('/editPosition', authenticateAdmin, editPosition);
router.delete('/deletePosition', authenticateAdmin, deletePosition);
router.get('/getCarBusinessTypes', authenticateAdmin, getCarBusinessTypes);
router.post('/addBusinessType', authenticateAdmin, addBusinessType);
router.post('/editBusinessType', authenticateAdmin, editBusinessType);
router.delete('/deleteBusinessType', authenticateAdmin, deleteBusinessType);
router.get('/getHashtags', authenticateAdmin, getHashtags);
router.post('/addHashtag', authenticateAdmin, addHashtag);
router.delete('/deleteHashtag', authenticateAdmin, deleteHashtag);
router.post('/editHashtag', authenticateAdmin, editHashtag);
router.get('/getEmployees', authenticateAdmin, getEmployees);
router.get('/getQuestions', authenticateAdmin, getQuestions);
router.post('/editQuestions', authenticateAdmin, editQuestions);

module.exports = router;