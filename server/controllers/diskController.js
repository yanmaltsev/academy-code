const pool = require('../config/database');
const { s3, BUCKET, PUBLIC_URL } = require('../config/s3');
const { 
    DeleteObjectCommand, 
    GetObjectCommand,
    PutObjectCommand,
    ListObjectsV2Command 
} = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

// ============== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ==============
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Б';
    const k = 1024;
    const sizes = ['Б', 'КБ', 'МБ', 'ГБ'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function getFilePreview(file) {
    if (file.mime_type?.startsWith('image/')) {
        return `${PUBLIC_URL}/${file.s3_key}`;
    }
    return null;
}

async function deleteS3Object(Key) {
    try {
        const command = new DeleteObjectCommand({
            Bucket: BUCKET,
            Key: Key
        });
        await s3.send(command);
        return true;
    } catch (error) {
        console.error('Ошибка удаления из S3:', error);
        throw error;
    }
}

// Рекурсивное удаление папки и всех её содержимого
async function deleteFolderAndContents(folderId, companyId) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // Получаем все файлы в этой папке
        const files = await client.query(
            'SELECT s3_key FROM files WHERE folder_id = $1',
            [folderId]
        );

        // Удаляем файлы из S3
        for (const file of files.rows) {
            await deleteS3Object(file.s3_key);
        }

        // Удаляем файлы из БД
        await client.query('DELETE FROM files WHERE folder_id = $1', [folderId]);

        // Получаем подпапки
        const subfolders = await client.query(
            'SELECT id FROM folders WHERE parent_id = $1',
            [folderId]
        );

        // Рекурсивно удаляем подпапки
        for (const subfolder of subfolders.rows) {
            await deleteFolderAndContents(subfolder.id, companyId);
        }

        // Удаляем саму папку
        await client.query('DELETE FROM folders WHERE id = $1', [folderId]);

        await client.query('COMMIT');
        return true;
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

// ============== ПАПКИ ==============

// Получить содержимое папки
const getFolderContents = async (req, res) => {
    const folderId = req.params.folderId || null;
    const companyId = req.user.company_id;

    try {
        // Получаем информацию о текущей папке
        let currentFolder = null;
        if (folderId) {
            const folderQuery = await pool.query(
                `SELECT f.*, 
                        u.name as created_by_name,
                        u.surname as created_by_surname
                FROM folders f
                LEFT JOIN users u ON f.created_by = u.id
                WHERE f.id = $1 AND (f.company_id = $2 OR f.company_id is NULL)
                ORDER BY f.company_id DESC`,
                [folderId, companyId]
            );
            currentFolder = folderQuery.rows[0] || null;
        }

        // Получаем подпапки
        let foldersQuery;
        if (folderId) {
            foldersQuery = await pool.query(
                `SELECT f.*, 
                    u.name as created_by_name,
                    u.surname as created_by_surname,
                    (SELECT COUNT(*) FROM files WHERE folder_id = f.id) as files_count,
                    (SELECT COUNT(*) FROM folders WHERE parent_id = f.id) as subfolders_count
                FROM folders f
                LEFT JOIN users u ON f.created_by = u.id
                WHERE f.parent_id = $1 AND (f.company_id = $2 OR f.company_id is NULL)
                ORDER BY f.company_id DESC, f.name`,
                [folderId, companyId]
            );
        } else {
            foldersQuery = await pool.query(
                `SELECT f.*, 
                    u.name as created_by_name,
                    u.surname as created_by_surname,
                    (SELECT COUNT(*) FROM files WHERE folder_id = f.id) as files_count,
                    (SELECT COUNT(*) FROM folders WHERE parent_id = f.id) as subfolders_count
                FROM folders f
                LEFT JOIN users u ON f.created_by = u.id
                WHERE f.parent_id IS NULL AND (f.company_id = $1 OR f.company_id is NULL)
                ORDER BY f.company_id DESC, f.name`,
                [companyId]
            );
        }

        // Получаем файлы
        let filesQuery;
        if (folderId) {
            filesQuery = await pool.query(
                `SELECT f.*, 
                    u.name as created_by_name,
                    u.surname as created_by_surname
                FROM files f
                LEFT JOIN users u ON f.created_by = u.id
                WHERE f.folder_id = $1 AND (f.company_id = $2 OR f.company_id is NULL)
                ORDER BY f.company_id DESC, f.created_at DESC`,
                [folderId, companyId]
            );
        } else {
            filesQuery = await pool.query(
                `SELECT f.*, 
                    u.name as created_by_name,
                    u.surname as created_by_surname
                FROM files f
                LEFT JOIN users u ON f.created_by = u.id
                WHERE f.folder_id IS NULL AND (f.company_id = $1 OR f.company_id is NULL)
                ORDER BY f.company_id DESC, f.created_at DESC`,
                [companyId]
            );
        }

        const files = filesQuery.rows.map(file => ({
            ...file,
            name: file.original_name || file.name,
            original_name: file.original_name || file.name,
            url: `${PUBLIC_URL}/${file.s3_key}`,
            size_formatted: formatFileSize(file.size),
            preview_url: getFilePreview(file)
        }));

        res.json({
            success: true,
            currentFolder: currentFolder,
            folders: foldersQuery.rows,
            files: files,
        });

    } catch (error) {
        console.error('Ошибка получения содержимого диска:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера при загрузке содержимого'
        });
    }
};

// Создать новую папку
const createFolder = async (req, res) => {
    const { name, parentId } = req.body;
    const userId = req.user.id;
    const companyId = req.user.company_id;

    if (!name || !name.trim()) {
        return res.status(400).json({
            success: false,
            message: 'Название папки не может быть пустым'
        });
    }

    try {
        // Проверяем, существует ли папка с таким именем
        let checkQuery;
        let checkParams;
        
        if (parentId) {
            checkQuery = `
                SELECT id FROM folders 
                WHERE name = $1 AND parent_id = $2 AND company_id = $3
            `;
            checkParams = [name.trim(), parentId, companyId];
        } else {
            checkQuery = `
                SELECT id FROM folders 
                WHERE name = $1 AND parent_id IS NULL AND company_id = $2
            `;
            checkParams = [name.trim(), companyId];
        }

        const checkResult = await pool.query(checkQuery, checkParams);

        if (checkResult.rows.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Папка с таким названием уже существует'
            });
        }

        // Создаем папку
        const folderId = uuidv4();
        const insertQuery = await pool.query(
            `INSERT INTO folders (id, name, parent_id, created_by, company_id)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [folderId, name.trim(), parentId || null, userId, companyId]
        );

        res.json({
            success: true,
            folder: insertQuery.rows[0],
            message: 'Папка успешно создана'
        });

    } catch (error) {
        console.error('Ошибка создания папки:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера при создании папки'
        });
    }
};

// Удалить папку
const deleteFolder = async (req, res) => {
    const { folderId } = req.params;
    const companyId = req.user.company_id;

    try {
        // Проверяем существование папки
        const folderCheck = await pool.query(
            'SELECT * FROM folders WHERE id = $1 AND company_id = $2',
            [folderId, companyId]
        );

        if (folderCheck.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Папка не найдена'
            });
        }

        const folder = folderCheck.rows[0];

        // Рекурсивно удаляем папку и всё содержимое
        await deleteFolderAndContents(folderId, companyId);

        res.json({
            success: true,
            message: `Папка "${folder.name}" успешно удалена`
        });

    } catch (error) {
        console.error('Ошибка удаления папки:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера при удалении папки'
        });
    }
};

// Переименовать папку
const renameFolder = async (req, res) => {
    const { folderId } = req.params;
    const { name } = req.body;
    const companyId = req.user.company_id;

    if (!name || !name.trim()) {
        return res.status(400).json({
            success: false,
            message: 'Название папки не может быть пустым'
        });
    }

    try {
        // Проверяем существование папки
        const folderCheck = await pool.query(
            'SELECT * FROM folders WHERE id = $1 AND company_id = $2',
            [folderId, companyId]
        );

        if (folderCheck.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Папка не найдена'
            });
        }

        const folder = folderCheck.rows[0];

        // Проверяем, нет ли папки с таким именем на том же уровне
        let checkQuery;
        let checkParams;
        
        if (folder.parent_id) {
            checkQuery = `
                SELECT id FROM folders 
                WHERE name = $1 AND parent_id = $2 AND company_id = $3 AND id != $4
            `;
            checkParams = [name.trim(), folder.parent_id, companyId, folderId];
        } else {
            checkQuery = `
                SELECT id FROM folders 
                WHERE name = $1 AND parent_id IS NULL AND company_id = $2 AND id != $3
            `;
            checkParams = [name.trim(), companyId, folderId];
        }

        const checkResult = await pool.query(checkQuery, checkParams);

        if (checkResult.rows.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Папка с таким названием уже существует'
            });
        }

        // Обновляем название
        const updateQuery = await pool.query(
            'UPDATE folders SET name = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
            [name.trim(), folderId]
        );

        res.json({
            success: true,
            folder: updateQuery.rows[0],
            message: 'Папка успешно переименована'
        });

    } catch (error) {
        console.error('Ошибка переименования папки:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера при переименовании папки'
        });
    }
};

// ============== ФАЙЛЫ ==============

// Загрузить файл
const uploadFile = async (req, res) => {
    if (!req.file) {
        return res.status(400).json({
            success: false,
            message: 'Файл не выбран'
        });
    }

    const { folderId } = req.body;
    const userId = req.user.id;
    const companyId = req.user.company_id || 1;

    try {
        const fileId = uuidv4();
        const ext = path.extname(req.file.originalname);
        
        // Используем уже декодированное имя
        const originalName = req.originalFileName || req.file.originalname;
        const s3FileName = req.s3FileName || req.file.key.split('/').pop();

        // Сохраняем в БД
        const query = `
            INSERT INTO files (
                id, name, original_name, folder_id, s3_key, s3_bucket, s3_endpoint,
                size, mime_type, extension, created_by, company_id
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
            RETURNING id, name, original_name, size, s3_key, created_at
        `;
        
        const values = [
            fileId,
            s3FileName,
            originalName,
            folderId || null,
            req.file.key,
            BUCKET,
            process.env.S3_ENDPOINT,
            req.file.size,
            req.file.mimetype,
            ext,
            userId,
            companyId
        ];

        const result = await pool.query(query, values);
        const file = result.rows[0];

        res.json({
            success: true,
            file: {
                ...file,
                name: file.original_name || file.name,
                original_name: file.original_name || file.name,
                url: `${PUBLIC_URL}/${file.s3_key}`,
                size_formatted: formatFileSize(file.size)
            },
            message: 'Файл успешно загружен'
        });

    } catch (error) {
        console.error('❌ Ошибка:', error);
        
        if (req.file?.key) {
            try {
                await s3.send(new DeleteObjectCommand({
                    Bucket: BUCKET,
                    Key: req.file.key
                }));
            } catch (e) {}
        }
        
        res.status(500).json({
            success: false,
            message: 'Ошибка: ' + (error.message || 'Неизвестная ошибка')
        });
    }
};

// Удалить файл
const deleteFile = async (req, res) => {
    const { fileId } = req.params;
    const companyId = req.user.company_id;

    try {
        // Получаем информацию о файле
        const fileQuery = await pool.query(
            'SELECT * FROM files WHERE id = $1 AND company_id = $2',
            [fileId, companyId]
        );

        if (fileQuery.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Файл не найден'
            });
        }

        const file = fileQuery.rows[0];

        // Удаляем из S3
        await deleteS3Object(file.s3_key);

        // Удаляем из БД
        await pool.query('DELETE FROM files WHERE id = $1', [fileId]);

        res.json({
            success: true,
            message: `Файл "${file.original_name}" успешно удален`
        });

    } catch (error) {
        console.error('Ошибка удаления файла:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера при удалении файла'
        });
    }
};

// Скачать файл
const downloadFile = async (req, res) => {
    const { fileId } = req.params;

    try {
        // Получаем информацию о файле
        const fileQuery = await pool.query(
            `SELECT f.*, 
                u.name as created_by_name,
                u.surname as created_by_surname
            FROM files f
            LEFT JOIN users u ON f.created_by = u.id
            WHERE f.id = $1`,
            [fileId]
        );

        if (fileQuery.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Файл не найден'
            });
        }

        const file = fileQuery.rows[0];

        // Увеличиваем счетчик скачиваний
        await pool.query(
            'UPDATE files SET downloads_count = downloads_count + 1 WHERE id = $1',
            [fileId]
        );

        // Создаем команду для GetObject с правильными параметрами
        const command = new GetObjectCommand({
            Bucket: file.s3_bucket,
            Key: file.s3_key,
            // Важно! Указываем имя файла для скачивания
            ResponseContentDisposition: `attachment; filename="${encodeURIComponent(file.original_name || file.name)}"`,
            // Важно! Указываем правильный MIME-тип
            ResponseContentType: file.mime_type
        });
        
        // Генерируем подписанную ссылку (действует 1 час)
        const signedUrl = await getSignedUrl(s3, command, { 
            expiresIn: 3600 
        });

        console.log('✅ Download URL generated for:', file.original_name || file.name);
        console.log('📄 MIME Type:', file.mime_type);

        res.json({
            success: true,
            url: signedUrl,
            fileName: file.original_name || file.name,
            mimeType: file.mime_type,
            size: file.size,
            size_formatted: formatFileSize(file.size)
        });

    } catch (error) {
        console.error('❌ Ошибка скачивания файла:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера при скачивании файла'
        });
    }
};

// Получить информацию о файле
const getFileInfo = async (req, res) => {
    const { fileId } = req.params;
    const companyId = req.user.company_id;

    try {
        const fileQuery = await pool.query(
            `SELECT f.*, 
                    u.name as created_by_name,
                    u.surname as created_by_surname,
                    f2.name as folder_name
             FROM files f
             LEFT JOIN users u ON f.created_by = u.id
             LEFT JOIN folders f2 ON f.folder_id = f2.id
             WHERE f.id = $1 AND f.company_id = $2`,
            [fileId, companyId]
        );

        if (fileQuery.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Файл не найден'
            });
        }

        const file = fileQuery.rows[0];

        // Увеличиваем счетчик просмотров
        await pool.query(
            'UPDATE files SET views_count = views_count + 1 WHERE id = $1',
            [fileId]
        );

        res.json({
            success: true,
            file: {
                ...file,
                url: `${PUBLIC_URL}/${file.s3_key}`,
                size_formatted: formatFileSize(file.size),
                preview_url: getFilePreview(file)
            }
        });

    } catch (error) {
        console.error('Ошибка получения информации о файле:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера при получении информации о файле'
        });
    }
};

// Переименовать файл
const renameFile = async (req, res) => {
    const { fileId } = req.params;
    const { name } = req.body;
    const companyId = req.user.company_id;

    if (!name || !name.trim()) {
        return res.status(400).json({
            success: false,
            message: 'Название файла не может быть пустым'
        });
    }

    try {
        // Проверяем существование файла
        const fileCheck = await pool.query(
            'SELECT * FROM files WHERE id = $1 AND company_id = $2',
            [fileId, companyId]
        );

        if (fileCheck.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Файл не найден'
            });
        }

        const file = fileCheck.rows[0];
        
        // Сохраняем расширение
        const ext = path.extname(file.original_name);
        let newName = name.trim();
        
        // Добавляем расширение, если его нет
        if (!newName.toLowerCase().endsWith(ext.toLowerCase())) {
            newName = newName + ext;
        }

        // Обновляем название
        const updateQuery = await pool.query(
            'UPDATE files SET name = $1, original_name = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
            [newName, fileId]
        );

        res.json({
            success: true,
            file: {
                ...updateQuery.rows[0],
                url: `${PUBLIC_URL}/${file.s3_key}`,
                size_formatted: formatFileSize(file.size),
                preview_url: getFilePreview(file)
            },
            message: 'Файл успешно переименован'
        });

    } catch (error) {
        console.error('Ошибка переименования файла:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера при переименовании файла'
        });
    }
};

// ============== ПОИСК ==============

// Поиск по файлам и папкам
const searchDisk = async (req, res) => {
    const { query } = req.query;
    const companyId = req.user.company_id;

    if (!query || query.length < 2) {
        return res.json({
            success: true,
            folders: [],
            files: []
        });
    }

    try {
        // Поиск папок
        const foldersQuery = await pool.query(
            `SELECT f.*, 
                    u.name as created_by_name,
                    u.surname as created_by_surname,
                    (SELECT COUNT(*) FROM files WHERE folder_id = f.id) as files_count,
                    (SELECT COUNT(*) FROM folders WHERE parent_id = f.id) as subfolders_count
             FROM folders f
             LEFT JOIN users u ON f.created_by = u.id
             WHERE (f.company_id = $1 OR f.company_id is NULL)
               AND f.name ILIKE $2
             ORDER BY f.name
             LIMIT 30`,
            [companyId, `%${query}%`]
        );

        // Поиск файлов
        const filesQuery = await pool.query(
            `SELECT f.*, 
                    u.name as created_by_name,
                    u.surname as created_by_surname,
                    f2.name as folder_name
            FROM files f
            LEFT JOIN users u ON f.created_by = u.id
            LEFT JOIN folders f2 ON f.folder_id = f2.id
            WHERE (f.company_id = $1 OR f.company_id is NULL) 
            AND (f.original_name ILIKE $2 OR f.original_name ILIKE $2)
            ORDER BY f.created_at DESC
            LIMIT 30`,
            [companyId, `%${query}%`]
        );

        // Форматируем файлы для ответа
        const files = filesQuery.rows.map(file => ({
            ...file,
            name: file.original_name || file.name,
            original_name: file.original_name || file.name,
            url: `${PUBLIC_URL}/${file.s3_key}`,
            size_formatted: formatFileSize(file.size),
            preview_url: getFilePreview(file)
        }));

        res.json({
            success: true,
            folders: foldersQuery.rows,
            files: files
        });

    } catch (error) {
        console.error('Ошибка поиска:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера при поиске'
        });
    }
};

// Переместить папку
const moveFolder = async (req, res) => {
    const { folderId } = req.params;
    const { parentId } = req.body;
    const companyId = req.user.company_id;

    try {
        // Проверяем существование папки
        const folderCheck = await pool.query(
            'SELECT * FROM folders WHERE id = $1 AND company_id = $2',
            [folderId, companyId]
        );

        if (folderCheck.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Папка не найдена'
            });
        }

        const folder = folderCheck.rows[0];

        // Нельзя переместить папку саму в себя
        if (folderId === parentId) {
            return res.status(400).json({
                success: false,
                message: 'Нельзя переместить папку саму в себя'
            });
        }

        // Проверяем целевую папку
        if (parentId) {
            const parentCheck = await pool.query(
                'SELECT * FROM folders WHERE id = $1 AND company_id = $2',
                [parentId, companyId]
            );

            if (parentCheck.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Целевая папка не найдена'
                });
            }

            // Проверяем, не пытаемся ли переместить папку в её же подпапку
            let currentId = parentId;
            while (currentId) {
                if (currentId === folderId) {
                    return res.status(400).json({
                        success: false,
                        message: 'Нельзя переместить папку в её же подпапку'
                    });
                }
                
                const parentResult = await pool.query(
                    'SELECT parent_id FROM folders WHERE id = $1',
                    [currentId]
                );
                currentId = parentResult.rows[0]?.parent_id;
            }
        }

        // Обновляем parent_id
        await pool.query(
            'UPDATE folders SET parent_id = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
            [parentId || null, folderId]
        );

        res.json({
            success: true,
            message: 'Папка перемещена'
        });

    } catch (error) {
        console.error('Ошибка перемещения папки:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера при перемещении папки'
        });
    }
};

// Переместить файл
const moveFile = async (req, res) => {
    const { fileId } = req.params;
    const { folderId } = req.body;
    const companyId = req.user.company_id;

    try {
        // Проверяем существование файла
        const fileCheck = await pool.query(
            'SELECT * FROM files WHERE id = $1 AND company_id = $2',
            [fileId, companyId]
        );

        if (fileCheck.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Файл не найден'
            });
        }

        // Проверяем целевую папку, если она указана
        if (folderId) {
            const folderCheck = await pool.query(
                'SELECT * FROM folders WHERE id = $1 AND company_id = $2',
                [folderId, companyId]
            );

            if (folderCheck.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Целевая папка не найдена'
                });
            }
        }

        // Обновляем folder_id
        await pool.query(
            'UPDATE files SET folder_id = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
            [folderId || null, fileId]
        );

        res.json({
            success: true,
            message: 'Файл перемещен'
        });

    } catch (error) {
        console.error('Ошибка перемещения файла:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера при перемещении файла'
        });
    }
};

// Получить размер диска компании
const getDiskSize = async (req, res) => {
    const companyId = req.user.company_id;

    try {
        // Получаем общий размер всех файлов компании
        const result = await pool.query(
            `SELECT COALESCE(SUM(size), 0) as total_size 
             FROM files 
             WHERE company_id = $1`,
            [companyId]
        );

        const totalSize = parseInt(result.rows[0].total_size);
        const maxSize = 1 * 1024 * 1024 * 1024; // 1 ГБ в байтах
        const remainingSize = maxSize - totalSize;

        res.json({
            success: true,
            total_size: totalSize,
            total_size_formatted: formatFileSize(totalSize),
            max_size: maxSize,
            max_size_formatted: '1 ГБ',
            remaining_size: remainingSize,
            remaining_size_formatted: formatFileSize(remainingSize),
            percentage: Math.round((totalSize / maxSize) * 100),
            is_near_limit: remainingSize < 50 * 1024 * 1024 // меньше 50 МБ
        });

    } catch (error) {
        console.error('Ошибка получения размера диска:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера при получении размера диска'
        });
    }
};


// ============== ЭКСПОРТ ==============

module.exports = {
    // Папки
    getFolderContents,
    createFolder,
    deleteFolder,
    renameFolder,
    moveFolder,
    
    // Файлы
    uploadFile,
    deleteFile,
    downloadFile,
    getFileInfo,
    renameFile,
    moveFile,
    
    // Поиск
    searchDisk,

    getDiskSize
};