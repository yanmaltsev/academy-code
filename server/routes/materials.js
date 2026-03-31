const express = require('express');
const { getMaterials, getMaterialById } = require('../controllers/materialsController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.get('/', authenticateToken, getMaterials);
router.get('/:materialId', authenticateToken, getMaterialById);

module.exports = router;