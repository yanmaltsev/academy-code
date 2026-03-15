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

const getCompanies = async (req, res) => {
    try {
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
            ORDER BY c.id ASC;`);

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

module.exports = { getUsersCount, getFeedback, getCompanyCount, getEducationCount, getCompanies };