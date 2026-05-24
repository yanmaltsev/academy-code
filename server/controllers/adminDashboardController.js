const pool = require('../config/database');

const getUsersCount = async (req, res) => {
    try {
        const allUsers = await pool.query(`SELECT id FROM users_positions`);
        const countAll = allUsers.rowCount;

        const lprUsers = await pool.query(`
            SELECT up.id
            FROM users_positions up
            INNER JOIN users u ON u.id = up.id_user
            WHERE up.id_position = 1
            AND u.date_unsubscription >= NOW()
        `);
        const countLpr = lprUsers.rowCount;

        const staffUsers = await pool.query(`
            SELECT up.id
            FROM users_positions up
            INNER JOIN users u ON u.id = up.id_user
            WHERE up.id_position != 1
            AND u.date_unsubscription >= NOW()
        `);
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

module.exports = {
    getUsersCount,
    getCompanyCount,
    getEducationCount,
};
