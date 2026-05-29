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

        const allLessons = await pool.query(`SELECT id FROM lessons WHERE id_category = 1`);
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

const getDashboardMetrics = async (req, res) => {
    try {
        const [
            lessonProgress,
            courseProgress,
            completions,
            subscriptions,
            assignments,
            testScores,
            activity,
        ] = await Promise.all([
            pool.query(`
                SELECT
                    COUNT(*) AS total_slots,
                    COUNT(*) FILTER (
                        WHERE ul.datetime IS NOT NULL
                    ) AS completed_slots
                FROM users_courses uc
                JOIN lessons l ON l.id_course = uc.id_course
                LEFT JOIN users_lessons ul
                    ON ul.id_user = uc.id_user
                    AND ul.id_lesson = l.id
            `),
            pool.query(`
                SELECT
                    COUNT(*) AS total_assignments,
                    COUNT(*) FILTER (WHERE is_completed) AS completed_assignments
                FROM (
                    SELECT
                        uc.id_user,
                        uc.id_course,
                        (
                            SELECT COUNT(*)
                            FROM lessons l
                            WHERE l.id_course = uc.id_course
                        ) = (
                            SELECT COUNT(*)
                            FROM users_lessons ul
                            WHERE ul.id_user = uc.id_user
                                AND ul.datetime IS NOT NULL
                                AND ul.id_lesson IN (
                                    SELECT id FROM lessons WHERE id_course = uc.id_course
                                )
                        ) AS is_completed
                    FROM users_courses uc
                ) course_progress
            `),
            pool.query(`
                SELECT
                    COUNT(*) FILTER (WHERE ul.datetime IS NOT NULL) AS total_lesson_completions,
                    COUNT(*) FILTER (
                        WHERE ul.datetime IS NULL
                            AND (ul.viewing = true OR COALESCE(ul.time_view, 0) > 0)
                    ) AS lessons_in_progress
                FROM users_lessons ul
            `),
            pool.query(`
                SELECT
                    COUNT(*) FILTER (
                        WHERE date_unsubscription >= NOW()
                            AND date_unsubscription <= NOW() + INTERVAL '7 days'
                    ) AS expiring_7_days,
                    COUNT(*) FILTER (
                        WHERE date_unsubscription >= NOW()
                            AND date_unsubscription <= NOW() + INTERVAL '30 days'
                    ) AS expiring_30_days,
                    COUNT(*) FILTER (
                        WHERE date_unsubscription < NOW()
                    ) AS expired_subscriptions
                FROM users
            `),
            pool.query(`
                SELECT
                    COUNT(*) AS course_assignments,
                    COUNT(DISTINCT id_user) AS users_with_courses
                FROM users_courses
            `),
            pool.query(`
                SELECT
                    ROUND(
                        COALESCE(
                            AVG(
                                CASE
                                    WHEN l.type = 3
                                        AND ul.datetime IS NOT NULL
                                        AND l.scores > 0
                                    THEN (ul.score * 100.0 / l.scores)
                                END
                            ),
                            0
                        ),
                        1
                    ) AS avg_test_score_percent
                FROM users_lessons ul
                JOIN lessons l ON l.id = ul.id_lesson
            `),
            pool.query(`
                SELECT COUNT(DISTINCT ul.id_user) AS active_learners_week
                FROM users_lessons ul
                WHERE ul.datetime IS NOT NULL
                    AND ul.datetime >= NOW() - INTERVAL '7 days'
            `),
        ]);

        const lessonRow = lessonProgress.rows[0];
        const courseRow = courseProgress.rows[0];
        const completionRow = completions.rows[0];
        const subscriptionRow = subscriptions.rows[0];
        const assignmentRow = assignments.rows[0];
        const testRow = testScores.rows[0];
        const activityRow = activity.rows[0];

        const totalLessonSlots = Number(lessonRow.total_slots) || 0;
        const completedLessonSlots = Number(lessonRow.completed_slots) || 0;
        const totalCourseAssignments = Number(courseRow.total_assignments) || 0;
        const completedCourseAssignments = Number(courseRow.completed_assignments) || 0;

        const avgLessonCompletionPercent = totalLessonSlots > 0
            ? Math.round((completedLessonSlots / totalLessonSlots) * 1000) / 10
            : 0;

        const avgCourseCompletionPercent = totalCourseAssignments > 0
            ? Math.round((completedCourseAssignments / totalCourseAssignments) * 1000) / 10
            : 0;

        res.json({
            success: true,
            avgLessonCompletionPercent,
            avgCourseCompletionPercent,
            totalLessonCompletions: Number(completionRow.total_lesson_completions) || 0,
            totalCourseCompletions: completedCourseAssignments,
            lessonsInProgress: Number(completionRow.lessons_in_progress) || 0,
            courseAssignments: Number(assignmentRow.course_assignments) || 0,
            usersWithCourses: Number(assignmentRow.users_with_courses) || 0,
            expiringSubscriptions7Days: Number(subscriptionRow.expiring_7_days) || 0,
            expiringSubscriptions30Days: Number(subscriptionRow.expiring_30_days) || 0,
            expiredSubscriptions: Number(subscriptionRow.expired_subscriptions) || 0,
            avgTestScorePercent: Number(testRow.avg_test_score_percent) || 0,
            activeLearnersWeek: Number(activityRow.active_learners_week) || 0,
        });
    } catch (error) {
        console.error('Ошибка при получении метрик дашборда:', error);

        res.status(500).json({
            success: false,
        });
    }
};

module.exports = {
    getUsersCount,
    getCompanyCount,
    getEducationCount,
    getDashboardMetrics,
};
