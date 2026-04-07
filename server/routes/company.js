const express = require('express');
const { getCompanies,
        getEmployees,
    } = require('../controllers/companyController');
const { authenticateAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateAdmin, getCompanies);
router.get('/employees', authenticateAdmin, getEmployees);

module.exports = router;