const multer = require('multer');
const multerS3 = require('multer-s3');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { s3, BUCKET } = require('../config/s3');

// Проверяем, что s3 клиент инициализирован
if (!s3 || !BUCKET) {
    console.error('❌ S3 client or bucket not configured!');
    throw new Error('S3 configuration error');
}

console.log('📦 Upload middleware initialized with bucket:', BUCKET);

// ============== ПРАВИЛЬНЫЕ MIME-ТИПЫ ==============
function getCorrectMimeType(filename) {
    const ext = path.extname(filename).toLowerCase();
    
    const mimeTypes = {
        // Документы Word
        '.doc': 'application/msword',
        '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        
        // Таблицы Excel
        '.xls': 'application/vnd.ms-excel',
        '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        
        // Презентации PowerPoint
        '.ppt': 'application/vnd.ms-powerpoint',
        '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        
        // PDF
        '.pdf': 'application/pdf',
        
        // Текстовые
        '.txt': 'text/plain',
        '.rtf': 'application/rtf',
        
        // Изображения
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.gif': 'image/gif',
        '.bmp': 'image/bmp',
        '.svg': 'image/svg+xml',
        '.webp': 'image/webp'
    };
    
    return mimeTypes[ext] || 'application/octet-stream';
}

// ============== ФИЛЬТР ФАЙЛОВ ==============
const fileFilter = (req, file, cb) => {
    const allowedExtensions = [
        '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.txt', '.rtf',
        '.jpg', '.jpeg', '.png', '.gif', '.bmp', '.svg', '.webp'
    ];

    const ext = path.extname(file.originalname).toLowerCase();
    
    if (allowedExtensions.includes(ext)) {
        cb(null, true);
    } else {
        cb(new Error(`Недопустимый тип файла: ${ext}`), false);
    }
};

// ============== ДЕКОДИРОВАНИЕ ИМЕНИ ФАЙЛА ==============
function decodeFilename(filename) {
    if (!filename) return filename;
    
    try {
        // Проверяем, есть ли русские буквы в UTF-8
        if (/[а-яА-Я]/.test(filename)) {
            return filename;
        }
        
        // Декодируем из Windows-1251
        if (filename.includes('Ð') || filename.includes('Ñ')) {
            console.log('🔍 Decoding filename from Windows-1251...');
            const buffer = Buffer.from(filename, 'binary');
            const decoded = buffer.toString('utf8');
            
            // Проверяем, получилось ли
            if (decoded && /[а-яА-Я]/.test(decoded)) {
                console.log('✅ Decoded filename:', decoded);
                return decoded;
            }
        }
    } catch (e) {
        console.error('Filename decode error:', e);
    }
    
    return filename;
}

// ============== S3 STORAGE ==============
const s3Storage = multerS3({
    s3: s3,
    bucket: BUCKET,
    
    // Правильный Content-Type по расширению
    contentType: (req, file, cb) => {
        const mimeType = getCorrectMimeType(file.originalname);
        console.log(`📄 Content-Type: ${mimeType} for ${file.originalname}`);
        cb(null, mimeType);
    },
    
    // Минимальные метаданные
    metadata: (req, file, cb) => {
        cb(null, {});
    },
    
    // Генерация ключа в S3
    key: (req, file, cb) => {
        try {
            const companyId = req.user?.company_id || '1';
            const folderId = req.body.folderId || 'root';
            const uniqueId = uuidv4();
            const ext = path.extname(file.originalname);
            
            // Декодируем имя файла
            const displayName = decodeFilename(file.originalname);
            
            // Генерируем уникальное имя для S3
            const fileName = `${uniqueId}${ext}`;
            const key = `companies/${companyId}/disk/${folderId}/${fileName}`;
            
            console.log('📤 Original:', file.originalname);
            console.log('📤 Display:', displayName);
            console.log('📤 S3 key:', key);
            console.log('📤 MIME:', getCorrectMimeType(file.originalname));
            
            // Сохраняем данные для контроллера
            req.originalFileName = displayName;
            req.s3FileName = fileName;
            req.fileMimeType = getCorrectMimeType(file.originalname);
            
            cb(null, key);
        } catch (error) {
            console.error('❌ Error generating S3 key:', error);
            cb(error);
        }
    }
});

// ============== MULTER CONFIG ==============
const uploadToS3 = multer({
    storage: s3Storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 50 * 1024 * 1024 // 50MB
    }
}).single('file');

// ============== MIDDLEWARE ==============
const uploadMiddleware = (req, res, next) => {
    uploadToS3(req, res, (err) => {
        if (err) {
            console.error('❌ Upload error:', err);
            
            if (err.code === 'LIMIT_FILE_SIZE') {
                return res.status(400).json({
                    success: false,
                    message: 'Файл слишком большой. Максимум 50MB'
                });
            }
            
            return res.status(500).json({
                success: false,
                message: 'Ошибка загрузки: ' + (err.message || 'Неизвестная ошибка')
            });
        }
        
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'Файл не выбран'
            });
        }
        
        // Устанавливаем правильный MIME-тип
        req.file.mimetype = req.fileMimeType || getCorrectMimeType(req.file.originalname);
        
        next();
    });
};

module.exports = { uploadToS3: uploadMiddleware };