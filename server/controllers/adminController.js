const pool = require('../config/database');

// Функция подсчета пользователей
const getUsersCount = async (req, res) => {
    try {
        // Получаем всех пользователей с их должностями и unlimited
        const usersResult = await pool.query(`
            SELECT DISTINCT 
                up.id_user,
                u.unlimited,
                EXISTS (
                    SELECT 1 FROM users_positions up2 
                    WHERE up2.id_user = up.id_user 
                    AND up2.id_position IN (1, 6)
                ) as is_lpr
            FROM users_positions up
            INNER JOIN users u ON u.id = up.id_user
        `);
        
        const allUsers = usersResult.rows;
        const countAll = allUsers.length; // Всего пользователей
        
        // Получаем LPR пользователей для проверки истечения подписки
        const lprUsersResult = await pool.query(`
            SELECT DISTINCT up.id_user, u.unlimited
            FROM users_positions up
            INNER JOIN users u ON u.id = up.id_user
            WHERE up.id_position IN (1, 6)
        `);
        
        const lprUserIds = lprUsersResult.rows.map(row => row.id_user);
        let countUnlimited = 0;
        
        // Получаем информацию о подписках для LPR пользователей (для проверки истечения)
        const apiKey = 'E6U0CWeYZwBt9c5Cgli3xD3OATfGFMh6y8ZpDByN';
        const lprSubscriptionInfo = [];
        
        for (const userId of lprUserIds) {
            // Сначала проверяем unlimited
            const userUnlimited = lprUsersResult.rows.find(row => row.id_user === userId)?.unlimited;
            
            if (userUnlimited === true) {
                countUnlimited += 1;
                // Если unlimited = true, подписка активна навсегда
                lprSubscriptionInfo.push({
                    userId,
                    hasAccess: true,
                    endDate: null, // Нет даты окончания
                    isUnlimited: true
                });
                continue;
            }
            
            // Иначе проверяем через API
            try {
                const response = await fetch(`https://api.club-avtokratiya.ru/w/users?platform_id=${userId}`, {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                        'api-key': apiKey
                    }
                });
                
                if (response.ok) {
                    const userData = await response.json();
                    let endDate = null;
                    let hasAccess = false;
                    
                    if (userData && userData.subscription_data && userData.subscription_data.end_date) {
                        endDate = new Date(userData.subscription_data.end_date);
                        const currentDate = new Date();
                        hasAccess = endDate >= currentDate;
                    }
                    
                    lprSubscriptionInfo.push({
                        userId,
                        hasAccess,
                        endDate,
                        isUnlimited: false
                    });
                } else {
                    lprSubscriptionInfo.push({
                        userId,
                        hasAccess: false,
                        endDate: null,
                        isUnlimited: false
                    });
                }
            } catch (error) {
                console.error(`Ошибка получения подписки для пользователя ${userId}:`, error);
                lprSubscriptionInfo.push({
                    userId,
                    hasAccess: false,
                    endDate: null,
                    isUnlimited: false
                });
            }
        }
        
        // Создаем карты для LPR пользователей
        const lprAccessMap = new Map();
        const lprEndDateMap = new Map();
        
        lprSubscriptionInfo.forEach(({ userId, hasAccess, endDate }) => {
            lprAccessMap.set(userId, hasAccess);
            lprEndDateMap.set(userId, endDate);
        });
        
        // Проверяем доступ для ВСЕХ пользователей (через LPR)
        // Для сотрудников доступ определяется через их LPR в компании
        const allAccessChecks = await Promise.all(
            allUsers.map(async (user) => {
                // Если пользователь LPR, берем его доступ из карты
                if (user.is_lpr) {
                    return {
                        userId: user.id_user,
                        hasAccess: lprAccessMap.get(user.id_user) || false
                    };
                } else {
                    // Для сотрудника ищем LPR в его компании
                    const companyQuery = `
                        SELECT u.id_company
                        FROM users u
                        WHERE u.id = $1
                    `;
                    const companyResult = await pool.query(companyQuery, [user.id_user]);
                    const companyId = companyResult.rows[0]?.id_company;
                    
                    if (companyId) {
                        // Находим LPR в той же компании
                        const lprInCompanyQuery = `
                            SELECT u.id
                            FROM users u
                            INNER JOIN users_positions up ON u.id = up.id_user
                            WHERE u.id_company = $1 AND up.id_position IN (1, 6)
                            LIMIT 1
                        `;
                        const lprInCompanyResult = await pool.query(lprInCompanyQuery, [companyId]);
                        
                        if (lprInCompanyResult.rows.length > 0) {
                            const lprId = lprInCompanyResult.rows[0].id;
                            return {
                                userId: user.id_user,
                                hasAccess: lprAccessMap.get(lprId) || false
                            };
                        }
                    }
                    
                    return {
                        userId: user.id_user,
                        hasAccess: false
                    };
                }
            })
        );
        
        // Создаем карту доступа для всех пользователей
        const accessMap = new Map();
        allAccessChecks.forEach(({ userId, hasAccess }) => {
            accessMap.set(userId, hasAccess);
        });
        
        // Считаем статистику
        let countSub = 0; // С активными подписками (все пользователи)
        let countLpr = 0; // ЛПР с активными подписками
        let countStaff = 0; // Сотрудники с активными подписками
        
        // Статистика по истечению подписок (только для LPR)
        let expiring7Days = 0;
        let expiring30Days = 0;
        let expired = 0;
        
        const now = new Date();
        const days7FromNow = new Date();
        days7FromNow.setDate(now.getDate() + 7);
        
        const days30FromNow = new Date();
        days30FromNow.setDate(now.getDate() + 30);
        
        for (const user of allUsers) {
            const hasAccess = accessMap.get(user.id_user);
            
            if (hasAccess) {
                countSub++;
                if (user.is_lpr) {
                    countLpr++;
                } else {
                    countStaff++;
                }
            }
        }
        
        // Подсчет истечения подписок только для LPR (игнорируем unlimited)
        for (const userId of lprUserIds) {
            const userUnlimited = lprUsersResult.rows.find(row => row.id_user === userId)?.unlimited;
            
            // Если unlimited = true, пропускаем (нет истечения)
            if (userUnlimited === true) {
                continue;
            }
            
            const endDate = lprEndDateMap.get(userId);
            
            if (endDate) {
                if (endDate < now) {
                    expired++;
                } else if (endDate <= days7FromNow) {
                    expiring7Days++;
                } else if (endDate <= days30FromNow) {
                    expiring30Days++;
                }
            }
        }
        
        // Статистика активности
        const [todayUsers, weekUsers, monthUsers, activeLearners, courseStats] = await Promise.all([
            pool.query(`SELECT COUNT(*) FROM users WHERE last_seans::date = CURRENT_DATE`),
            pool.query(`SELECT COUNT(*) FROM users WHERE last_seans >= NOW() - INTERVAL '7 days'`),
            pool.query(`SELECT COUNT(*) FROM users WHERE last_seans >= NOW() - INTERVAL '30 days'`),
            pool.query(`
                SELECT COUNT(DISTINCT ul.id_user) AS count
                FROM users_lessons ul
                WHERE ul.datetime IS NOT NULL
                    AND ul.datetime >= NOW() - INTERVAL '7 days'
            `),
            pool.query(`
                SELECT
                    COUNT(*) AS course_assignments,
                    COUNT(DISTINCT id_user) AS users_with_courses
                FROM users_courses
            `)
        ]);
        
        const countToday = Number(todayUsers.rows[0].count);
        const countWeek = Number(weekUsers.rows[0].count);
        const countMonth = Number(monthUsers.rows[0].count);
        const activeLearnersWeek = Number(activeLearners.rows[0].count);
        const courseAssignments = Number(courseStats.rows[0].course_assignments);
        const usersWithCourses = Number(courseStats.rows[0].users_with_courses);
        
        res.json({
            success: true,
            countAll: countAll, // всего пользователей
            countLpr: countLpr, // активных лпр и экспертов
            countStaff: countStaff, // активных сотрудников
            countToday: countToday, // авторизованных за сегодня
            countWeek: countWeek, // авторизованных за неделю
            countMonth: countMonth, // авторизованных за месяц
            countSub: countSub, // всего активных подписок
            countUnlimited: countUnlimited, // безлимитники
            activeLearnersWeek: activeLearnersWeek, // проходили обучение за неделю
            courseAssignments: courseAssignments, // всего назначений курсов
            usersWithCourses: usersWithCourses, // пользователей с назначенными курсами
            expiringSubscriptions7Days: expiring7Days, // истекает в ближайшие 7 дней (только LPR, без unlimited)
            expiringSubscriptions30Days: expiring30Days, // истекает в ближайшие 30 дней (только LPR, без unlimited)
            expiredSubscriptions: expired, // подписка уже истекла (только LPR, без unlimited)
        });
    } catch (error) {
        console.error('Ошибка в getUsersCount:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка при получении статистики пользователей'
        });
    }
};

// Функция подсчета компаний
const getCompanyCount = async (req, res) => {
    try {
        const allCompanies = await pool.query(`SELECT id FROM companies`);
        const countAll = allCompanies.rowCount; // количество компаний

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

        const allLessons = await pool.query(`SELECT id FROM lessons WHERE id_category = 1`);
        const countLessons = allLessons.rowCount;

        const allСourseAssignments = await pool.query(`SELECT id FROM users_courses`);
        const courseAssignments = allСourseAssignments.rowCount;

         const [
            lessonProgress, // 1. Общее количество назначенных уроков, 2. Количество завершенных назначенных уроков
            courseProgress, // 1. Общее количество назначенных курсов, 2. Количество завершенных назначенных курсов
            completions, // 1. Полностью завершенные уроки 2. Уроки в процессе
            testScores, // Средний процент выполнения завершённых тестов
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
            `)
        ]);

        const lessonRow = lessonProgress.rows[0];
        const courseRow = courseProgress.rows[0];
        const completionRow = completions.rows[0];
        const testRow = testScores.rows[0];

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
            countCourses: countCourses, // Количество курсов
            countLessons: countLessons, // Количество уроков
            courseAssignments: courseAssignments, // Количество назначений курсов
            avgLessonCompletionPercent, // Средний % прохождения уроков
            avgCourseCompletionPercent, // Средний % прохождения курсов
            totalLessonCompletions: Number(completionRow.total_lesson_completions) || 0, // Всего уроков пройдено
            totalCourseCompletions: completedCourseAssignments, // Всего курсов пройдено
            lessonsInProgress: Number(completionRow.lessons_in_progress) || 0, // Уроков в процессе
            avgTestScorePercent: Number(testRow.avg_test_score_percent) || 0 // Средний балл прохождения тестов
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