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

        const activeSub = await pool.query(`
            SELECT COUNT(*)
            FROM users
            WHERE date_unsubscription >= NOW();
        `);
        const countSub = Number(activeSub.rows[0].count);

        res.json({
            success: true,
            countAll: countAll,
            countLpr: countLpr,
            countStaff: countStaff,
            countToday: countToday,
            countWeek: countWeek,
            countMonth: countMonth,
            countSub: countSub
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
        const allCompanies = await pool.query(`SELECT id FROM company`);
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

const getCompanies = async (req, res) => {
    try {
        const { search } = req.query;
        let whereClause = '';
        let queryParams = [];

        if (search) {
            whereClause = 'WHERE c.name ILIKE $1';
            queryParams.push(`%${search.trim()}%`);
        }
        const result = await pool.query(`
            SELECT 
                c.name, 
                c.id,
                (
                    SELECT STRING_AGG(u.name || ' ' || u.surname, ', ')
                    FROM users u
                    INNER JOIN users_positions up ON u.id = up.id_user
                    WHERE u.id_company = c.id AND up.id_position = 1
                ) AS owners,
                (
                    SELECT COUNT(*) 
                    FROM users u 
                    WHERE u.id_company = c.id
                ) AS total_employees
            FROM company c
            ${whereClause}
            ORDER BY c.id ASC;`, queryParams);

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

const getEmployees = async (req, res) => {
    try {
        const { companyId } = req.query;

        const result = await pool.query(`SELECT * FROM users WHERE id_company = $1`, [companyId]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Сотрудников не найдено'
            });
        }
        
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

const getQuestions = async (req, res) => {
    try {
        const { id } = req.query;

        if (id) {
            const result = await pool.query(`
                SELECT q.id, q.question, q.image, a.answer, a.correct, a.id as id_answer, l.name, l.id as id_lesson
                FROM questions q
                INNER JOIN answers a ON q.id = a.id_question
                INNER JOIN lessons l ON q.id_test = l.id
                WHERE l.id = $1
                ORDER BY q.id
            `, [id]);
            
            res.json({
                success: true,
                requests: result.rows
            });
        } else {
            const result = await pool.query(`
                SELECT q.id, q.question, q.image, a.answer, a.correct, a.id as id_answer, l.name, l.id as id_lesson
                FROM questions q
                INNER JOIN answers a ON q.id = a.id_question
                INNER JOIN lessons l ON q.id_test = l.id
                ORDER BY q.id
            `);
            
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

const editQuestions = async (req, res) => {
    try {
        const { changes } = req.body;
        const changesNew = mergeChanges(changes);

        if (!changesNew) {
            return res.status(400).json({
                success: false,
                message: 'Не было внесено изменений'
            });
        }

        for (const change of changesNew) {
            if (typeof change.answerId !== 'string') {
                if (change.value_answer !== null) {
                    await pool.query(
                        `UPDATE answers 
                        SET answer = $1 
                        WHERE id = $2`,
                        [change.value_answer, change.answerId]
                    );
                }
                
                if (change.value_correct !== null) {
                    await pool.query(
                        `UPDATE answers 
                        SET correct = $1 
                        WHERE id = $2`,
                        [change.value_correct, change.answerId]
                    );
                }

                if (change.delete !== null) {
                    await pool.query(
                        `DELETE FROM answers WHERE id = $1`,
                        [change.answerId]
                    );
                }
            } else {
                if (change.delete === null) {
                    await pool.query(
                        `INSERT INTO answers (answer, id_test, id_question, correct)
                        VALUES ($1, $2, $3, $4)`,
                        [change.value_answer, change.testId, change.questionId, change.value_correct]
                    );
                }
            }
        }

        res.status(201).json({
            success: true,
            message: 'Вопросы обновлены',
        });

    } catch (error) {
        console.error('Ошибка при редактировании вопросов:', error);

        res.status(500).json({
            success: false,
            message: 'Внутренняя ошибка сервера' + error
        });
    }
};

function mergeChanges(changes) {
    const mergedMap = new Map();

    changes.forEach(change => {
        const { answerId, questionId, testId, value, type } = change;

        if (!mergedMap.has(answerId)) {
            mergedMap.set(answerId, {
                answerId,
                questionId,
                testId,
                value_answer: null,
                value_correct: null,
                delete: null
            });
        }

        const target = mergedMap.get(answerId);
        
        if (type === 'answer') {
            target.value_answer = value;
        } else if (type === 'correct') {
            target.value_correct = value;
        } else if (type === 'delete') {
            target.delete = type;
        }
    });

    return Array.from(mergedMap.values());
}

module.exports = { 
    getUsersCount, 
    getCompanyCount, 
    getEducationCount, 
    getCompanies, 
    getEmployees,
    getQuestions,
    editQuestions
};