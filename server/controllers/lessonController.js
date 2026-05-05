const pool = require('../config/database');
const { checkUserAccess } = require('../utils/accessCheck');

const getLesson = async (req, res) => {
    const { lessonId } = req.params;
    const userId = req.user.id;

    try {
        const userTypeQuery = `
            SELECT id_type 
            FROM users 
            WHERE id = $1
        `;
        const userTypeResult = await pool.query(userTypeQuery, [userId]);
        const userType = userTypeResult.rows[0]?.id_type || null;

        // Проверяем доступ пользователя
        let hasAccess = await checkUserAccess(userId);
        
        // Получаем информацию об уроке и его позиции в категории
        const lessonInfoQuery = `
            SELECT 
                l.id,
                l.name,
                l.id_category,
                l.type,
                l.link,
                l.id_course,
                l.scores,
                l.abstract,
                l.id_author,
                l.number,
                c.id_type_user as course_type,
                (
                    SELECT COUNT(*) 
                    FROM lessons l2 
                    WHERE l2.id_category = l.id_category 
                    AND l2.id_category != 1
                    AND l2.date < l.date
                ) + 1 as position_in_category
            FROM lessons l
            LEFT JOIN courses c ON c.id = l.id_course
            WHERE l.id = $1
        `;
        
        const lessonInfoResult = await pool.query(lessonInfoQuery, [lessonId]);
        
        if (lessonInfoResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Урок не найден'
            });
        }
        
        const lessonInfo = lessonInfoResult.rows[0];
        const courseType = lessonInfo.course_type;
        
        if (courseType && courseType !== 1 && courseType === userType) {
            hasAccess = true;
        }
        else if (courseType && courseType !== 1 && courseType !== userType){
            hasAccess = false;
        }
        
        if (lessonInfo.id_category === 1) {
            const lessonNumber = parseInt(lessonInfo.number, 10);
            isFirstLesson = lessonNumber === 1;
        } else {
            // Для остальных категорий проверяем позицию
            const positionInCategory = parseInt(lessonInfo.position_in_category, 10);
            isFirstLesson = positionInCategory === 1;
        }
        
        // Если нет доступа и это не первый урок в категории - запрещаем
        if (!hasAccess && !isFirstLesson) {
            return res.status(403).json({
                success: false,
                message: 'Доступ ограничен. Оформите подписку для просмотра этого урока.',
                need_subscription: true,
                is_first_lesson: false
            });
        }
        
        // Если нет доступа, но это первый урок - разрешаем, но с пометкой
        const isLimitedAccess = !hasAccess && isFirstLesson;
        
        const query = `
        SELECT 
            l.id,
            l.name,
            l.type,
            l.link,
            l.id_course,
            l.scores,
            l.id_category,
            l.abstract,
            l.id_author,

            m.description as module_description,
            tl.ru_name as type_name,
            (
                SELECT COUNT(*) 
                FROM modules m2 
                WHERE m2.id_course = l.id_course 
                AND m2.id < m.id
            ) + 1 as module_number,
            (
                SELECT COUNT(*) 
                FROM lessons l2 
                WHERE l2.id_course = l.id_course 
                AND l2.type = 1 
                AND l2.id_module = l.id_module 
                AND l2.number < l.number
            ) + 1 as lesson_in_module_number,
            (
                SELECT COUNT(*) 
                FROM lessons l2 
                WHERE l2.id_course = l.id_course 
                AND l2.type = 1 
                AND l2.number < l.number
            ) + 1 as number,
            ul.id as user_lesson_id,
            ul.viewing,
            ul.time_view,
            ul.datetime as completed_at,
            ul.score,
            ul.attempt,
            u.name as author_name,
            u.surname as author_surname,
            u.description as author_description
        FROM lessons l
        LEFT JOIN types_lessons tl ON l.type = tl.id
        LEFT JOIN users_lessons ul ON ul.id_lesson = l.id AND ul.id_user = $2
        LEFT JOIN modules m ON m.id = l.id_module
        LEFT JOIN users u ON u.id = l.id_author
        WHERE l.id = $1
        `;

        const result = await pool.query(query, [lessonId, userId]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Урок не найден'
            });
        }

        const lessonData = result.rows[0];
        
        // Если записи users_lessons нет (user_lesson_id null), создаём её
        if (!lessonData.user_lesson_id) {
            const insertQuery = `
                INSERT INTO users_lessons (id_user, id_lesson, viewing, time_view, datetime, score, attempt)
                VALUES ($1, $2, false, 0, NULL, NULL, NULL)
                RETURNING id, viewing, time_view, datetime, score, attempt
            `;
            const insertResult = await pool.query(insertQuery, [userId, lessonId]);
            const newProgress = insertResult.rows[0];
            
            lessonData.viewing = newProgress.viewing;
            lessonData.time_view = newProgress.time_view;
            lessonData.completed_at = newProgress.datetime;
            lessonData.score = newProgress.score;
            lessonData.attempt = newProgress.attempt;
        } else {
            lessonData.completed_at = lessonData.completed_at;
        }

        const filesQuery = `
            SELECT 
                fl.id,
                fl.id_lesson,
                fl.name as file_name,
                fl.link as file_link,
                fl.type
            FROM files_lessons fl
            WHERE fl.id_lesson = $1
            ORDER BY fl.id
        `;

        const filesResult = await pool.query(filesQuery, [lessonId]);
        const files = filesResult.rows;

        const lesson = {
            id: lessonData.id,
            name: lessonData.name,
            type: lessonData.type,
            link: lessonData.link,
            id_course: lessonData.id_course,
            id_category: lessonData.id_category,
            id_author: lessonData.id_author,
            author: lessonData.author_name + ' ' + lessonData.author_surname,
            author_description: lessonData.author_description,
            abstract: lessonData.abstract,
            number: lessonData.number,
            module_description: lessonData.module_description,
            type_name: lessonData.type_name,
            module_number: lessonData.module_number,
            lesson_in_module_number: lessonData.lesson_in_module_number,
            is_lesson_completed: !!lessonData.completed_at,
            viewing: lessonData.viewing,
            time_view: lessonData.time_view,
            completed_at: lessonData.completed_at,
            score: lessonData.score,
            attempt: lessonData.attempt,
            files: files,
            has_full_access: hasAccess,
            is_limited_access: isLimitedAccess
        };

        res.json({
            success: true,
            lesson,
            subscription_required: !hasAccess && !isFirstLesson
        });

    } catch (error) {
        console.error('Ошибка получения урока:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера при получении урока'
        });
    }
};

const getFile = async (req, res) => {
    const { fileId } = req.params;

    try {
        const query = `
        SELECT 
            fl.id,
            fl.name,
            fl.link,
            fl.id_lesson,
            l.id_course
        FROM files_lessons fl
        JOIN lessons l ON l.id = fl.id_lesson
        WHERE fl.id = $1
        `;

        const result = await pool.query(query, [fileId]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Файл не найден'
            });
        }

        const file = result.rows[0];

        res.json({
            success: true,
            file: file
        });

    } catch (error) {
        console.error('Ошибка получения файла:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера при получении файла'
        });
    }
};

const recordLessonProgress = async (req, res) => {
    const { lessonId } = req.params;
    const userId = req.user.id;
    const { action, time_view } = req.body;

    try {
        const checkQuery = 'SELECT id, time_view, viewing, datetime FROM users_lessons WHERE id_user = $1 AND id_lesson = $2';
        const checkResult = await pool.query(checkQuery, [userId, lessonId]);

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Запись прогресса не найдена'
            });
        }

        const record = checkResult.rows[0];
        let updateQuery = '';
        let params = [];

        switch (action) {
            case 'time':
                if (typeof time_view !== 'number' || time_view <= 0) {
                    return res.status(400).json({ success: false, message: 'Некорректное значение time_view' });
                }
                // Округляем до целого числа
                const roundedTime = Math.round(time_view);
                const newTime = record.time_view + roundedTime;
                updateQuery = 'UPDATE users_lessons SET time_view = $1 WHERE id = $2 RETURNING *';
                params = [newTime, record.id];
                break;
                
            case 'viewing':
                if (record.viewing) {
                    return res.json({ success: true, message: 'viewing уже true', progress: record });
                }
                updateQuery = 'UPDATE users_lessons SET viewing = true WHERE id = $1 RETURNING *';
                params = [record.id];
                break;
                
            case 'complete':
                if (record.datetime) {
                    return res.json({ success: true, message: 'Урок уже завершен', progress: record });
                }
                const lessonScoresQuery = 'SELECT scores FROM lessons WHERE id = $1';
                const lessonScoresResult = await pool.query(lessonScoresQuery, [lessonId]);
                const scores = lessonScoresResult.rows[0]?.scores || 0;
                
                updateQuery = 'UPDATE users_lessons SET datetime = NOW(), score = $1 WHERE id = $2 RETURNING *';
                params = [scores, record.id];
                break;
                
            default:
                return res.status(400).json({ success: false, message: 'Некорректное действие' });
        }

        const updateResult = await pool.query(updateQuery, params);
        res.json({
            success: true,
            message: 'Прогресс обновлен',
            progress: updateResult.rows[0]
        });

    } catch (error) {
        console.error('Ошибка записи прогресса урока:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера при записи прогресса урока'
        });
    }
};

const getLessons = async (req, res) => {
    try {
        const userId = req.user.id;
        const { category, page = 1, limit = 10 } = req.query;
        const offset = (parseInt(page) - 1) * parseInt(limit);
        
        // Проверяем доступ
        const hasAccess = await checkUserAccess(userId);
        
        // Получаем общее количество материалов для категории
        let countQuery = `
            SELECT COUNT(*) as total
            FROM lessons
            WHERE 1=1
        `;
        let countParams = [];
        let countParamCounter = 1;
        
        if (category) {
            countQuery += ` AND id_category = $${countParamCounter}`;
            countParams.push(category);
            countParamCounter++;
        }
        
        const countResult = await pool.query(countQuery, countParams);
        const totalCount = parseInt(countResult.rows[0]?.total) || 0;
        
        let query = `
            SELECT 
                id, 
                name, 
                description, 
                date,
                COALESCE(
                    (
                        SELECT ARRAY_AGG(h.name ORDER BY h.number)
                        FROM lessons_hashtags lh
                        JOIN hashtags h ON lh.id_hashtag = h.id
                        WHERE lh.id_lesson = l.id
                    ),
                    '{}'
                ) as hashtags
            FROM lessons l
            WHERE 1=1
        `;
        
        let queryParams = [];
        let paramCounter = 1;
        
        if (category) {
            query += ` AND id_category = $${paramCounter}`;
            queryParams.push(category);
            paramCounter++;
        }
        
        // Определяем порядок сортировки
        const sortOrder = hasAccess ? 'DESC' : 'ASC';
        
        query += ` ORDER BY date ${sortOrder} LIMIT $${paramCounter} OFFSET $${paramCounter + 1}`;
        queryParams.push(parseInt(limit), offset);
        
        const result = await pool.query(query, queryParams);
        
        // Добавляем флаг disabled для материалов (если нет доступа)
        let lessonsWithDisabled = result.rows;
        
        if (!hasAccess) {
            // Вычисляем глобальный индекс первого элемента на текущей странице
            const globalStartIndex = offset;
            
            lessonsWithDisabled = result.rows.map((lesson, index) => {
                const globalIndex = globalStartIndex + index;
                // Только первый элемент в общем списке (глобальный индекс = 0) доступен
                const isFirstGlobal = globalIndex === 0;
                
                return {
                    ...lesson,
                    disabled: !isFirstGlobal // true для всех, кроме самого первого материала
                };
            });
        } else {
            lessonsWithDisabled = result.rows.map(lesson => ({
                ...lesson,
                disabled: false
            }));
        }
        
        const totalPages = Math.ceil(totalCount / parseInt(limit));

        res.json({
            success: true,
            lessons: lessonsWithDisabled,
            has_access: hasAccess,
            pagination: {
                currentPage: parseInt(page),
                totalPages: totalPages,
                totalItems: totalCount,
                itemsPerPage: parseInt(limit),
                hasNextPage: parseInt(page) < totalPages,
                hasPrevPage: parseInt(page) > 1
            }
        });

    } catch (error) {
        console.error('Ошибка получения материалов:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера при получении материалов'
        });
    }
};


module.exports = {
  getLesson,
  recordLessonProgress,
  getFile,
  getLessons
};