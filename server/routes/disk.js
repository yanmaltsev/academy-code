const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const { uploadToS3 } = require('../middleware/upload');
const {getFolderContents,
    createFolder,
    renameFolder,
    deleteFolder,
    moveFolder,
    renameFile,
    uploadFile,
    deleteFile,
    downloadFile,
    getFileInfo,
    moveFile,
    searchDisk,
    getDiskSize
} = require('../controllers/diskController');

const router = express.Router();

// ============== ПАПКИ ==============
router.get('/folder/:folderId?', authenticateToken, getFolderContents);
router.post('/folder', authenticateToken, createFolder);
router.put('/folder/:folderId', authenticateToken, renameFolder);
router.delete('/folder/:folderId', authenticateToken, deleteFolder);
router.put('/folder/:folderId/move', authenticateToken, moveFolder);

// ============== ФАЙЛЫ ==============
router.post('/file', 
    authenticateToken, 
    uploadToS3,
    uploadFile
);

router.put('/file/:fileId', authenticateToken, renameFile);
router.delete('/file/:fileId', authenticateToken, deleteFile);
router.get('/file/:fileId/download', authenticateToken, downloadFile);
router.get('/file/:fileId', authenticateToken, getFileInfo);
router.put('/file/:fileId/move', authenticateToken, moveFile);

// ============== ПОИСК ==============
router.get('/search', authenticateToken, searchDisk);

router.get('/size', authenticateToken, getDiskSize);

module.exports = router;