const express = require('express');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const {
    getUsersCount,
    getCompanyCount,
    getEducationCount,
    getDashboardMetrics,
} = require('../controllers/adminDashboardController');
const {
    getCompanies,
    addCompany,
    getEmployees,
} = require('../controllers/adminCompanyController');
const {
    getQuestions,
    editQuestions,
} = require('../controllers/adminQuestionController');
const { getMaterials } = require('../controllers/adminMaterialsController');
const {
    getCourses,
    getCoursesLessons,
    getOtherCoursesLessons,
    saveLessonsQueue,
    addCourse,
    editCourse,
    deleteCourse,
    getTypesInfoCourses,
} = require('../controllers/adminCourseController');
const {
    getLessons,
    getAddLessonInfo,
    addLesson,
    editLesson,
    deleteLesson,
    lessonInfo,
} = require('../controllers/adminLessonController');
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
const {
    getAuthors,
    addAuthor,
    editAuthor,
    deleteAuthor,
    getUsersWithoutDescription,
    promoteUserToAuthor,
} = require('../controllers/adminAuthorController');
const {
    getBanners,
    addBanner,
    editBanner,
    deleteBanner,
} = require('../controllers/adminBannerController');
const { authenticateAdmin } = require('../middleware/auth');

const router = express.Router();
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }
});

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
router.get('/dashboard/metrics', authenticateAdmin, getDashboardMetrics);
router.get('/getCompanies', authenticateAdmin, getCompanies);
router.post('/companies/add', authenticateAdmin, addCompany);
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
router.get('/authors/get', authenticateAdmin, getAuthors);
router.get('/authors/users-without-description', authenticateAdmin, getUsersWithoutDescription);
router.post('/authors/add', authenticateAdmin, upload.single('image'), addAuthor);
router.post('/authors/promote', authenticateAdmin, upload.single('image'), promoteUserToAuthor);
router.post('/authors/edit', authenticateAdmin, upload.single('image'), editAuthor);
router.delete('/authors/delete', authenticateAdmin, deleteAuthor);
router.get('/banners/get', authenticateAdmin, getBanners);
router.post('/banners/add', authenticateAdmin, upload.single('image'), addBanner);
router.post('/banners/edit', authenticateAdmin, upload.single('image'), editBanner);
router.delete('/banners/delete', authenticateAdmin, deleteBanner);
router.get('/getQuestions', authenticateAdmin, getQuestions);
router.post('/editQuestions', authenticateAdmin, editQuestions);
router.get('/getMaterials', authenticateAdmin, getMaterials);
router.get('/getCourses', authenticateAdmin, getCourses);
router.get('/getCourses/:id', authenticateAdmin, getCourses);
router.get('/getCourses/lessons/:id', authenticateAdmin, getCoursesLessons);
router.get('/getCourses/otherLessons/:id', authenticateAdmin, getOtherCoursesLessons);
router.post('/courses/saveLessonsQueue', authenticateAdmin, saveLessonsQueue);
router.post('/courses/add', authenticateAdmin, upload.single('image'), addCourse);
router.post('/courses/edit', authenticateAdmin, upload.single('image'), editCourse);
router.delete('/courses/delete', authenticateAdmin, deleteCourse);
router.get('/courses/typesInfo', authenticateAdmin, getTypesInfoCourses);
router.get('/lessons/get', authenticateAdmin, getLessons);
router.get('/lessons/getAddLessonInfo', authenticateAdmin, getAddLessonInfo);
router.post('/lessons/add', authenticateAdmin, addLesson);
router.post('/lessons/edit', authenticateAdmin, editLesson);
router.delete('/lessons/delete', authenticateAdmin, deleteLesson);
router.get('/lessons/info/:id', authenticateAdmin, lessonInfo);

module.exports = router;
