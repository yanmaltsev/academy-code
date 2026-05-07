const pool = require('../config/database');

// Функция подсчета пользователей
const getUsersCount = async (req, res) => {
    try {
        const allUsers = await pool.query(`SELECT id FROM users_positions`);
        const countAll = allUsers.rowCount;

        const lprUsers = await pool.query(`SELECT id FROM users_positions WHERE id_position = 1`);
        const countLpr = lprUsers.rowCount;

        const staffUsers = await pool.query(`SELECT id FROM users_positions WHERE id_position != 1`);
        const countStaff = staffUsers.rowCount;

        const todayUsers = await pool.query(`
            SELECT COUNT(*)
            FROM users
            WHERE last_seans >= CURRENT_DATE
            AND last_seans < CURRENT_DATE + INTERVAL '1 day'
        `);
        const countToday = Number(todayUsers.rows[0].count);

        const weekUsers = await pool.query(`
            SELECT COUNT(*)
            FROM users
            WHERE last_seans >= NOW() - INTERVAL '7 days';
        `);
        const countWeek = Number(weekUsers.rows[0].count);

        const monthUsers = await pool.query(`
            SELECT COUNT(*)
            FROM users
            WHERE last_seans >= NOW() - INTERVAL '30 days';
        `);
        const countMonth = Number(monthUsers.rows[0].count);

        res.json({
            success: true,
            countAll: countAll,
            countLpr: countLpr,
            countStaff: countStaff,
            countToday: countToday,
            countWeek: countWeek,
            countMonth: countMonth
        });
    } catch (error) {
        console.log(error);

        res.status(500).json({
            success: false,
        });
    }
};

// Функция подсчета компаний
const getCompanyCount = async (req, res) => {
    try {
        const allCompanies = await pool.query(`SELECT id FROM companies`);
        const countAll = allCompanies.rowCount;

        res.json({
            success: true,
            countAll: countAll
        });
    } catch (error) {
        console.log(error);

        res.status(500).json({
            success: false,
        });
    }
};

// Функция подсчета всего, что связано с обучением
const getEducationCount = async (req, res) => {
    try {
        const allCourses = await pool.query(`SELECT id FROM courses`);
        const countCourses = allCourses.rowCount;

        const allLessons = await pool.query(`SELECT id FROM lessons`);
        const countLessons = allLessons.rowCount;

        res.json({
            success: true,
            countCourses: countCourses,
            countLessons: countLessons
        });
    } catch (error) {
        console.log(error);

        res.status(500).json({
            success: false,
        });
    }
};

// Функция получения обратной связи
const getFeedback = async (req, res) => {
    try {
        const result = await pool.query(`SELECT f.*, u.name, u.surname
                                        FROM feedback f
                                        LEFT JOIN users u ON f.id_user = u.id`);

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

// CRUD Типы бизнеса
const getCarBusinessTypes = async (req, res) => {
    try {
        const { id } = req.query;

        if (id) {
            const result = await pool.query(`SELECT * FROM types_business WHERE id = $1`, [id]);
            
            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Хэштег не найден'
                });
            }
            
            res.json({
                success: true,
                requests: result.rows[0]
            });
        } else {
            const result = await pool.query(`SELECT * FROM types_business ORDER BY id`);
            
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

const addBusinessType = async (req, res) => {
    try {
        const { name } = req.body;

        if (!name) {
            return res.status(400).json({
                success: false,
                message: 'Поле не было заполнено'
            });
        }

        const checkExisting = await pool.query(
            'SELECT id FROM types_business WHERE name = $1',
            [name]
        );

        if (checkExisting.rows.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Тип бизнеса с таким названием уже существует'
            });
        }

        const result = await pool.query(
            `INSERT INTO types_business (name) 
            VALUES ($1) 
            RETURNING id, name`,
            [name]
        );

        res.status(201).json({
            success: true,
            message: 'Тип бизнеса успешно добавлен',
            position: result.rows[0]
        });

    } catch (error) {
        console.error('Ошибка при добавлении типа бизнеса:', error);

        res.status(500).json({
            success: false,
            message: 'Внутренняя ошибка сервера'
        });
    }
};

const editBusinessType = async (req, res) => {
    try {
        const { name, businessTypeId } = req.body;

        if (!name) {
            return res.status(400).json({
                success: false,
                message: 'Поля не были заполнены'
            });
        }

        const checkExisting = await pool.query(
            'SELECT id FROM types_business WHERE name = $1 AND id != $2',
            [name, businessTypeId]
        );

        if (checkExisting.rows.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Тип бизнеса с таким названием уже существует'
            });
        }

        const result = await pool.query(
            `UPDATE types_business SET
            name = $1 WHERE id = $2
            RETURNING id, name`,
            [name, businessTypeId]
        );

        res.status(201).json({
            success: true,
            message: 'Тип бизнеса успешно отредактирован',
            businessType: result.rows[0]
        });

    } catch (error) {
        console.error('Ошибка при редактировании типа бизнеса:', error);

        res.status(500).json({
            success: false,
            message: 'Внутренняя ошибка сервера'
        });
    }
};

const deleteBusinessType = async (req, res) => {
    const {id} = req.body;

    try {
        const result = await pool.query(`DELETE FROM types_business WHERE id = $1`, [id]);

        res.json({
            success: true,
        }); 
    } catch (error) {
        console.log(error);

        res.status(500).json({
            success: false,
        }); 
    }
};

const getPositions = async (req, res) => {
    try {
        const { id } = req.query;

        if (id) {
            const result = await pool.query(`SELECT * FROM positions WHERE id = $1`, [id]);
            
            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Должность не найдена'
                });
            }
            
            res.json({
                success: true,
                requests: result.rows[0]
            });
        } else {
            const result = await pool.query(`SELECT * FROM positions ORDER BY id`);
            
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

const addPosition = async (req, res) => {
    try {
        const { ruName, name, descr } = req.body;

        if (!ruName || !name) {
            return res.status(400).json({
                success: false,
                message: 'Поля не были заполнены'
            });
        }

        const result = await pool.query(
            `INSERT INTO positions (ru_name, name, description_courses) 
            VALUES ($1, $2, $3) 
            RETURNING id, ru_name, name, description_courses`,
            [ruName, name, descr || null]
        );

        res.status(201).json({
            success: true,
            message: 'Должность успешно добавлена',
            position: result.rows[0]
        });

    } catch (error) {
        console.error('Ошибка при добавлении должности:', error);

        res.status(500).json({
            success: false,
            message: 'Внутренняя ошибка сервера'
        });
    }
};

const editPosition = async (req, res) => {
    try {
        const { ruName, name, descr, positionId } = req.body;

        if (!ruName || !name) {
            return res.status(400).json({
                success: false,
                message: 'Поля не были заполнены'
            });
        }

        const result = await pool.query(
            `UPDATE positions 
            SET ru_name = $1, name = $2, description_courses = $3 
            WHERE id = $4
            RETURNING id, ru_name, name, description_courses`,
            [ruName, name, descr || null, positionId]
        );

        res.status(201).json({
            success: true,
            message: 'Должность успешно отредактирована',
            position: result.rows[0]
        });

    } catch (error) {
        console.error('Ошибка при редактировании должности:', error);

        res.status(500).json({
            success: false,
            message: 'Внутренняя ошибка сервера'
        });
    }
};

const deletePosition = async (req, res) => {
    const {id} = req.body;

    try {
        const result = await pool.query(`DELETE FROM positions WHERE id = $1`, [id]);

        res.json({
            success: true,
        }); 
    } catch (error) {
        console.log(error);

        res.status(500).json({
            success: false,
        }); 
    }
};

const getHashtags = async (req, res) => {
    try {
        const { id } = req.query;

        if (id) {
            const result = await pool.query(`SELECT * FROM hashtags WHERE id = $1`, [id]);
            
            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Хэштег не найден'
                });
            }
            
            res.json({
                success: true,
                requests: result.rows[0]
            });
        } else {
            const result = await pool.query(`SELECT * FROM hashtags ORDER BY id`);
            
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

const addHashtag = async (req, res) => {
    try {
        const { name } = req.body;

        if (!name) {
            return res.status(400).json({
                success: false,
                message: 'Поле не было заполнено'
            });
        }

        const checkExisting = await pool.query(
            'SELECT id FROM hashtags WHERE name = $1',
            [name]
        );

        if (checkExisting.rows.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Хэштег с таким названием уже существует'
            });
        }

        const result = await pool.query(
            `INSERT INTO hashtags (name) 
            VALUES ($1) 
            RETURNING id, name`,
            [name]
        );

        res.status(201).json({
            success: true,
            message: 'Хэштег успешно добавлен',
            hashtag: result.rows[0]
        });

    } catch (error) {
        console.error('Ошибка при добавлении хэштега:', error);

        res.status(500).json({
            success: false,
            message: 'Внутренняя ошибка сервера'
        });
    }
};

const deleteHashtag = async (req, res) => {
    const {id} = req.body;

    try {
        const result = await pool.query(`DELETE FROM hashtags WHERE id = $1`, [id]);

        res.json({
            success: true,
        }); 
    } catch (error) {
        console.log(error);

        res.status(500).json({
            success: false,
        }); 
    }
};

const editHashtag = async (req, res) => {
    try {
        const { name, hashtagId } = req.body;

        if (!name) {
            return res.status(400).json({
                success: false,
                message: 'Поля не были заполнены'
            });
        }

        const checkExisting = await pool.query(
            'SELECT id FROM hashtags WHERE name = $1 AND id != $2',
            [name, hashtagId]
        );

        if (checkExisting.rows.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Хэштег с таким названием уже существует'
            });
        }

        const result = await pool.query(
            `UPDATE hashtags SET
            name = $1 WHERE id = $2
            RETURNING id, name`,
            [name, hashtagId]
        );

        res.status(201).json({
            success: true,
            message: 'Хэштег успешно отредактирован',
            hashtag: result.rows[0]
        });

    } catch (error) {
        console.error('Ошибка при редактировании хэштега:', error);

        res.status(500).json({
            success: false,
            message: 'Внутренняя ошибка сервера'
        });
    }
};

module.exports = {
    getUsersCount,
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
    // Хештеги
    getHashtags,
    addHashtag,
    deleteHashtag,
    editHashtag,
};