const pool = require('../config/database');

const getLesson = async (req, res) => {
    const { lessonId } = req.params;
    const userId = req.user.id;

    try {
        const query = `
        SELECT 
            l.id,
            l.name,
            l.type,
            l.link,
            l.id_course,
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
            CASE 
                WHEN ul.id_lesson IS NULL THEN false 
                ELSE true 
            END AS is_lesson_completed
            FROM lessons l
            LEFT JOIN types_lessons tl ON l.type = tl.id
            LEFT JOIN users_lessons ul ON ul.id_lesson = l.id AND ul.id_user = $2
            LEFT JOIN modules m ON m.id = l.id_module
            WHERE l.id = $1
        `;

        const result = await pool.query(query, [lessonId, userId]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Урок не найден'
            });
        }

        const lesson = result.rows[0];

        // Получаем файлы, связанные с уроком
        const filesQuery = `
            SELECT 
                fl.id,
                fl.id_lesson,
                fl.name as file_name,
                fl.link as file_link,
                fl.type
            FROM files_lessons fl
            JOIN lessons l ON l.id = fl.id_lesson
            WHERE fl.id_lesson = $1
            ORDER BY fl.id
        `;

        const filesResult = await pool.query(filesQuery, [lessonId]);
        const files = filesResult.rows;

        res.json({
            success: true,
            lesson: {
                ...lesson,
                files: files
            }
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

    try {
        // Проверяем, существует ли урок
        const lessonQuery = 'SELECT id, scores FROM lessons WHERE id = $1';
        const lessonResult = await pool.query(lessonQuery, [lessonId]);

        if (lessonResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Урок не найден'
            });
        }

        const lesson = lessonResult.rows[0];

        // Проверяем, не был ли урок уже пройден
        const checkProgressQuery = 'SELECT id FROM users_lessons WHERE id_user = $1 AND id_lesson = $2';
        const checkProgressResult = await pool.query(checkProgressQuery, [userId, lessonId]);

        if (checkProgressResult.rows.length > 0) {
            return res.json({
                success: true,
                message: 'Прогресс урока уже записан',
                progress: checkProgressResult.rows[0]
            });
        }

        // Для видео и файлов сразу ставим баллы, для тестов - 0
        let score = 0;
        if (lesson.scores && (req.body.type === 1 || req.body.type === 2)) {
            score = lesson.scores;
        }

        // Записываем прогресс
        const insertQuery = `
        INSERT INTO users_lessons (id_user, id_lesson, score)
        VALUES ($1, $2, $3)
        RETURNING id, id_user, id_lesson, score
        `;

        const insertResult = await pool.query(insertQuery, [userId, lessonId, score]);

        res.json({
            success: true,
            message: 'Прогресс урока записан',
            progress: insertResult.rows[0]
        });

        } catch (error) {
            console.error('Ошибка записи прогресса урока:', error);
            res.status(500).json({
                success: false,
                message: 'Ошибка сервера при записи прогресса урока'
            });
        }
};

module.exports = {
  getLesson,
  recordLessonProgress,
  getFile
};