const pool = require('../config/database');
const bcrypt = require('bcryptjs');
const { PutObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const { s3, BUCKET } = require('../config/s3');

const USER_IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg'];

const deleteUserImages = async (userId) => {
    for (const ext of USER_IMAGE_EXTENSIONS) {
        const key = `users/${userId}${ext}`;

        try {
            await s3.send(new DeleteObjectCommand({
                Bucket: BUCKET,
                Key: key,
            }));
        } catch (s3Error) {
            if (s3Error.name !== 'NoSuchKey') {
                console.error(`Ошибка S3 при удалении ${key}:`, s3Error);
            }
        }
    }
};

const uploadUserImage = async (userId, image) => {
    await deleteUserImages(userId);

    const key = `users/${userId}.png`;

    await s3.send(new PutObjectCommand({
        Bucket: BUCKET,
        Key: key,
        Body: image.buffer,
        ContentType: image.mimetype || 'image/png',
        ACL: 'public-read',
    }));
};

const getAuthors = async (req, res) => {
    try {
        const { id, search } = req.query;

        if (id) {
            const result = await pool.query(
                `SELECT u.id, u.login, u.name, u.surname, u.description, u.id_company,
                    c.name AS company_name,
                    (SELECT COUNT(*) FROM lessons l WHERE l.id_author = u.id) AS lessons_count
                FROM users u
                LEFT JOIN company c ON c.id = u.id_company
                WHERE u.id = $1 AND u.description IS NOT NULL`,
                [id]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Автор не найден',
                });
            }

            return res.json({
                success: true,
                requests: result.rows[0],
            });
        }

        let whereClause = 'WHERE u.description IS NOT NULL';
        const queryParams = [];

        if (search) {
            whereClause += ` AND (
                u.name ILIKE $1 OR
                u.surname ILIKE $1 OR
                u.login ILIKE $1 OR
                u.description ILIKE $1 OR
                c.name ILIKE $1 OR
                CONCAT(u.name, ' ', u.surname) ILIKE $1
            )`;
            queryParams.push(`%${search.trim()}%`);
        }

        const result = await pool.query(
            `SELECT u.id, u.login, u.name, u.surname, u.description, u.id_company,
                c.name AS company_name,
                (SELECT COUNT(*) FROM lessons l WHERE l.id_author = u.id) AS lessons_count
            FROM users u
            LEFT JOIN company c ON c.id = u.id_company
            ${whereClause}
            ORDER BY u.id`,
            queryParams
        );

        res.json({
            success: true,
            requests: result.rows,
        });
    } catch (error) {
        console.error('Ошибка при получении авторов:', error);

        res.status(500).json({
            success: false,
            requests: [],
        });
    }
};

const addAuthor = async (req, res) => {
    try {
        const { login, password, name, surname, description, id_company } = req.body;
        const image = req.file;

        if (!login || !password || !name || !surname || !description || !id_company || !image) {
            return res.status(400).json({
                success: false,
                message: 'Заполните все обязательные поля',
            });
        }

        const existingUser = await pool.query('SELECT id FROM users WHERE login = $1', [login.trim()]);

        if (existingUser.rows.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Пользователь с таким логином уже существует',
            });
        }

        const companyResult = await pool.query('SELECT id FROM company WHERE id = $1', [id_company]);

        if (companyResult.rows.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Выбранная компания не найдена',
            });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        const companyId = companyResult.rows[0].id;

        const result = await pool.query(
            `INSERT INTO users (
                login, password, name, surname, description,
                id_company, date_subscription, date_unsubscription
            ) VALUES ($1, $2, $3, $4, $5, $6, NOW(), '2099-12-31 23:59:59')
            RETURNING id, login, name, surname, description`,
            [login.trim(), hashedPassword, name.trim(), surname.trim(), description.trim(), companyId]
        );

        const userId = result.rows[0].id;
        await uploadUserImage(userId, image);

        res.status(201).json({
            success: true,
            message: 'Автор успешно добавлен',
            author: result.rows[0],
        });
    } catch (error) {
        console.error('Ошибка при добавлении автора:', error);

        res.status(500).json({
            success: false,
            message: 'Внутренняя ошибка сервера',
        });
    }
};

const editAuthor = async (req, res) => {
    try {
        const { id, name, surname, description } = req.body;
        const image = req.file;

        if (!id || !name || !surname || !description) {
            return res.status(400).json({
                success: false,
                message: 'Заполните все обязательные поля',
            });
        }

        const existing = await pool.query(
            'SELECT id FROM users WHERE id = $1 AND description IS NOT NULL',
            [id]
        );

        if (existing.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Автор не найден',
            });
        }

        const result = await pool.query(
            `UPDATE users
            SET name = $1, surname = $2, description = $3
            WHERE id = $4 AND description IS NOT NULL
            RETURNING id, login, name, surname, description`,
            [name.trim(), surname.trim(), description.trim(), id]
        );

        if (image) {
            await uploadUserImage(id, image);
        }

        res.json({
            success: true,
            message: 'Автор успешно обновлён',
            author: result.rows[0],
        });
    } catch (error) {
        console.error('Ошибка при редактировании автора:', error);

        res.status(500).json({
            success: false,
            message: 'Внутренняя ошибка сервера',
        });
    }
};

const deleteAuthor = async (req, res) => {
    try {
        const { id } = req.body;

        if (!id) {
            return res.status(400).json({
                success: false,
                message: 'ID автора не указан',
            });
        }

        const existing = await pool.query(
            'SELECT id FROM users WHERE id = $1 AND description IS NOT NULL',
            [id]
        );

        if (existing.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Автор не найден',
            });
        }

        await pool.query('UPDATE users SET description = NULL WHERE id = $1', [id]);

        res.json({
            success: true,
            message: 'Автор успешно удалён',
        });
    } catch (error) {
        console.error('Ошибка при удалении автора:', error);

        res.status(500).json({
            success: false,
            message: 'Внутренняя ошибка сервера',
        });
    }
};

const getUsersWithoutDescription = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT u.id, u.login, u.name, u.surname, u.id_company,
                c.name AS company_name
            FROM users u
            LEFT JOIN company c ON c.id = u.id_company
            WHERE u.description IS NULL
            ORDER BY u.surname, u.name`
        );

        res.json({
            success: true,
            requests: result.rows,
        });
    } catch (error) {
        console.error('Ошибка при получении пользователей:', error);

        res.status(500).json({
            success: false,
            requests: [],
        });
    }
};

const promoteUserToAuthor = async (req, res) => {
    try {
        const { id, description } = req.body;
        const image = req.file;

        if (!id || !description?.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Выберите пользователя и укажите описание',
            });
        }

        const existing = await pool.query(
            'SELECT id FROM users WHERE id = $1 AND description IS NULL',
            [id]
        );

        if (existing.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Пользователь не найден или уже является автором',
            });
        }

        const result = await pool.query(
            `UPDATE users
            SET description = $1
            WHERE id = $2 AND description IS NULL
            RETURNING id, login, name, surname, description`,
            [description.trim(), id]
        );

        if (image) {
            await uploadUserImage(id, image);
        }

        res.json({
            success: true,
            message: 'Пользователь назначен автором',
            author: result.rows[0],
        });
    } catch (error) {
        console.error('Ошибка при назначении автора:', error);

        res.status(500).json({
            success: false,
            message: 'Внутренняя ошибка сервера',
        });
    }
};

module.exports = {
    getAuthors,
    addAuthor,
    editAuthor,
    deleteAuthor,
    getUsersWithoutDescription,
    promoteUserToAuthor,
};
