const pool = require('../config/database');
const path = require('path');
const { PutObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const { s3, BUCKET } = require('../config/s3');

const getCourses = async (req, res) => {
    try {
        const { id } = req.params;

        if (id) {
            const result = await pool.query(`SELECT c.*, t.name as type FROM courses c
                LEFT JOIN types_users t ON t.id = c.id_type_user
                WHERE c.id = $1`, [id]);
            
            res.json({
                success: true,
                requests: result.rows
            });
        } else {
            const { search } = req.query;
            let whereClause = '';
            let queryParams = [];

            if (search) {
                whereClause = `WHERE c.name ILIKE $1 OR c.description ILIKE $1 OR t.name ILIKE $1 OR CAST(c.year AS TEXT) ILIKE $1`;
                queryParams.push(`%${search.trim()}%`);
            }

            const result = await pool.query(`SELECT c.*, t.name as type FROM courses c
                LEFT JOIN types_users t ON t.id = c.id_type_user
                ${whereClause}
                ORDER BY c.id`, queryParams);
            
            res.json({
                success: true,
                requests: result.rows
            });
        }
    } catch (error) {
        console.log(error);

        res.status(500).json({
            success: false,
            requests: []
        }); 
    }
};

const getCoursesLessons = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(`SELECT l.*, t.ru_name as type_name FROM lessons l
            LEFT JOIN types_lessons t on t.id = l.type
            LEFT JOIN courses_lessons c on c.id_lesson = l.id
            WHERE c.id_course = $1
            ORDER BY c.lesson_order`, [id]);
        
        res.json({
            success: true,
            requests: result.rows
        });
    } catch (error) {
        console.log(error);

        res.status(500).json({
            success: false,
            requests: []
        }); 
    }
};

const getOtherCoursesLessons = async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(`SELECT l.*, t.ru_name as type_name FROM lessons l
            LEFT JOIN types_lessons t ON t.id = l.type
            WHERE l.id NOT IN (
                SELECT id_lesson 
                FROM courses_lessons 
                WHERE id_course = $1
            )
            AND l.id_category = 1
            ORDER BY l.id`, [id]);
        
        res.json({
            success: true,
            requests: result.rows
        });
    } catch (error) {
        console.log(error);

        res.status(500).json({
            success: false,
            requests: []
        }); 
    }
};

const saveLessonsQueue = async (req, res) => {
    try {
        const { orderedMaterials, id } = req.body;

        await pool.query(`DELETE FROM courses_lessons WHERE id_course = $1`, [id]);

        for (let i = 0; i < orderedMaterials.length; i++) {
            const lesson = orderedMaterials[i];
            await pool.query(
                `INSERT INTO courses_lessons (id_course, id_lesson, lesson_order) 
                VALUES ($1, $2, $3)`,
                [id, lesson.id, i]
            );
        }

        res.status(201).json({
            success: true,
            message: 'Уроки успешно отредактированы',
        });

    } catch (error) {
        console.error('Ошибка при редактировании уроков:', error);

        res.status(500).json({
            success: false,
            message: 'Внутренняя ошибка сервера'
        });
    }
};

const addCourse = async (req, res) => {
    try {
        const { name, descr, type, business, positions } = req.body;
        const image = req.file;

        if (!name || !descr || !type || !image) {
            return res.status(400).json({
                success: false,
                message: 'Поля не были заполнены'
            });
        }

        let businessIds = [];
        let positionIds = [];

        try {
            businessIds = business ? JSON.parse(business) : [];
            positionIds = positions ? JSON.parse(positions) : [];
        } catch (e) {
            return res.status(400).json({ success: false, message: 'Неверный формат' });
        }

        const currentYear = new Date().getFullYear();
        const result = await pool.query(
            `INSERT INTO courses (name, description, id_type_user, year) 
            VALUES ($1, $2, $3, $4) RETURNING id`,
            [name, descr, type, currentYear]
        );

        const courseId = result.rows[0].id;
        const ext = path.extname(image.originalname || '').toLowerCase() || '.jpg';
        const key = `courses/${courseId}${ext}`;

        await s3.send(new PutObjectCommand({
            Bucket: BUCKET,
            Key: key,
            Body: image.buffer,
            ContentType: image.mimetype,
            ACL: 'public-read'
        }));

        if (businessIds.length > 0) {
            const values = businessIds.map(id => `(${courseId}, ${id})`).join(',');
            await pool.query(`INSERT INTO courses_business (id_course, id_business) VALUES ${values}`);
        }

        if (positionIds.length > 0) {
            const values = positionIds.map(id => `(${courseId}, ${id})`).join(',');
            await pool.query(`INSERT INTO courses_positions (id_course, id_position) VALUES ${values}`);
        }

        res.status(201).json({
            success: true,
            message: 'Курс успешно добавлен',
            course: result.rows[0]
        });

    } catch (error) {
        console.error('Ошибка при добавлении курса:', error);

        res.status(500).json({
            success: false,
            message: 'Внутренняя ошибка сервера'
        });
    }
};

const editCourse = async (req, res) => {
    try {
        const { name, descr, year, type, id } = req.body;
        const image = req.file;

        if (!name || !descr || !year || !type) {
            return res.status(400).json({
                success: false,
                message: 'Поля не были заполнены'
            });
        }

        if (image) {
            const extensions = ['.png', '.jpg', '.jpeg'];
            let deletedFromS3 = false;

            for (const ext of extensions) {
                const key = `courses/${id}${ext}`;

                try {
                    await s3.send(new DeleteObjectCommand({
                        Bucket: BUCKET,
                        Key: key
                    }));
                    deletedFromS3 = true;
                    console.log(`Изображение удалено: ${key}`);
                } catch (s3Error) {
                    if (s3Error.name !== 'NoSuchKey') {
                        console.error(`Ошибка S3 при удалении ${key}:`, s3Error);
                    }
                }
            }

            const ext = path.extname(image.originalname || '').toLowerCase() || '.jpg';
            const key = `courses/${id}${ext}`;

            await s3.send(new PutObjectCommand({
                Bucket: BUCKET,
                Key: key,
                Body: image.buffer,
                ContentType: image.mimetype,
                ACL: 'public-read'
            }));
        }

        const result = await pool.query(
            `UPDATE courses 
            SET name = $1, description = $2, year = $3, id_type_user = $4
            WHERE id = $5`,
            [name, descr, year, type, id]
        );

        res.status(201).json({
            success: true,
            message: 'Курс успешно отредактирован',
            position: result.rows[0]
        });

    } catch (error) {
        console.error('Ошибка при редактировании курса:', error);

        res.status(500).json({
            success: false,
            message: 'Внутренняя ошибка сервера'
        });
    }
};

const deleteCourse = async (req, res) => {
    const {id} = req.body;

    try {
        await pool.query('BEGIN');
            await pool.query(`DELETE FROM courses WHERE id = $1`, [id]);
            await pool.query(`DELETE FROM courses_business WHERE id_course = $1`, [id]);
            await pool.query(`DELETE FROM courses_lessons WHERE id_course = $1`, [id]);
            await pool.query(`DELETE FROM courses_positions WHERE id_course = $1`, [id]);
        await pool.query('COMMIT');

        const extensions = ['.png', '.jpg', '.jpeg'];
        for (const ext of extensions) {
            const key = `courses/${id}${ext}`;
            try {
                await s3.send(new DeleteObjectCommand({
                    Bucket: BUCKET,
                    Key: key
                }));
            } catch (s3Error) {
                if (s3Error.name !== 'NoSuchKey') {
                    console.error(`Ошибка S3 при удалении ${key}:`, s3Error);
                }
            }
        }

        res.json({
            success: true,
        }); 
    } catch (error) {
        await pool.query('ROLLBACK'); 
        console.log(error);
        res.status(500).json({
            success: false,
        }); 
    }
};

const getTypesInfoCourses = async (req, res) => {
    try {
        const business = await pool.query(`SELECT * FROM types_business`);
        const users = await pool.query(`SELECT * FROM types_users`);
        const positions = await pool.query(`SELECT * FROM positions`);
        
        res.json({
            success: true,
            business: business.rows,
            users: users.rows,
            positions: positions.rows
        });
    } catch (error) {
        console.log(error);

        res.status(500).json({
            success: false,
            requests: []
        }); 
    }
};

module.exports = {
    getCourses,
    getCoursesLessons,
    getOtherCoursesLessons,
    saveLessonsQueue,
    addCourse,
    editCourse,
    deleteCourse,
    getTypesInfoCourses,
};
