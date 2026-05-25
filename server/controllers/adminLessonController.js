const pool = require('../config/database');

const getLessons = async (req, res) => {
    try {
        const { search } = req.query;
        let searchClause = '';
        let queryParams = [];

        if (search) {
            searchClause = ` AND (
                l.name ILIKE $1 OR
                t.ru_name ILIKE $1 OR
                u.name ILIKE $1 OR
                u.surname ILIKE $1 OR
                CONCAT(u.name, ' ', u.surname) ILIKE $1
            )`;
            queryParams.push(`%${search.trim()}%`);
        }

        const result = await pool.query(`SELECT l.*, t.ru_name AS type_name, u.name AS user_name, u.surname AS user_surname FROM lessons l
            LEFT JOIN types_lessons t ON t.id = l.type 
            LEFT JOIN users u ON u.id = l.id_author 
            WHERE l.id_category = 1${searchClause} ORDER BY l.id`, queryParams);
        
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

const getAddLessonInfo = async (req, res) => {
    try {
        const types = await pool.query(`SELECT * FROM types_lessons`);
        const authors = await pool.query(`SELECT * FROM users WHERE description IS NOT NULL ORDER BY id`);
        const questions = await pool.query(`SELECT * FROM questions ORDER BY id`);
        
        res.json({
            success: true,
            types: types.rows,
            authors: authors.rows,
            questions: questions.rows
        });
    } catch (error) {
        console.log(error);

        res.status(500).json({
            success: false,
            result: []
        }); 
    }
};

const addLesson = async (req, res) => {
    try {
        const { name, score, type, link, author, questions, testQuestions } = req.body;

        if (!name || !score || !type || !author) {
            return res.status(400).json({
                success: false,
                message: 'Поля не были заполнены'
            });
        }

        if (type == 3 && testQuestions) {
            if (!Array.isArray(testQuestions) || testQuestions.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Добавьте хотя бы один вопрос для теста'
                });
            }

            for (const q of testQuestions) {
                if (!q.question || !String(q.question).trim()) {
                    return res.status(400).json({
                        success: false,
                        message: 'Текст вопроса не может быть пустым'
                    });
                }

                const answers = Array.isArray(q.answers) ? q.answers.filter(a => a.answer && String(a.answer).trim()) : [];
                if (answers.length === 0) {
                    return res.status(400).json({
                        success: false,
                        message: 'У каждого вопроса должен быть хотя бы один ответ'
                    });
                }

                if (!answers.some(a => a.correct)) {
                    return res.status(400).json({
                        success: false,
                        message: 'У каждого вопроса должен быть хотя бы один верный ответ'
                    });
                }
            }
        }

        let finalLink = null;
        if (type == 1 && link) {
            const idMatch = link.match(/kinescope\.io\/embed\/([a-zA-Z0-9]+)/);
            const videoId = idMatch ? idMatch[1] : null;

            if (videoId) {
                finalLink = videoId;
            } else {
                finalLink = null;
            }
        }

        await pool.query('BEGIN');

        const result = await pool.query(
            `INSERT INTO lessons (name, type, link, scores, id_author) 
            VALUES ($1, $2, $3, $4, $5) RETURNING id`,
            [name, type, finalLink, score, author]
        );
        const lessonId = result.rows[0].id;

        if (type == 3 && testQuestions) {
            for (const q of testQuestions) {
                const questionResult = await pool.query(
                    `INSERT INTO questions (question, id_test) VALUES ($1, $2) RETURNING id`,
                    [String(q.question).trim(), lessonId]
                );
                const questionId = questionResult.rows[0].id;

                await pool.query(
                    `INSERT INTO lessons_questions (id_lesson, id_question) VALUES ($1, $2)`,
                    [lessonId, questionId]
                );

                const answers = q.answers.filter(a => a.answer && String(a.answer).trim());
                for (const a of answers) {
                    await pool.query(
                        `INSERT INTO answers (answer, id_test, id_question, correct) VALUES ($1, $2, $3, $4)`,
                        [String(a.answer).trim(), lessonId, questionId, !!a.correct]
                    );
                }
            }
        } else if (type == 3 && questions) {
            const values = questions.map(id => `(${lessonId}, ${id})`).join(',');
            await pool.query(`INSERT INTO lessons_questions (id_lesson, id_question) VALUES ${values}`);
        }

        await pool.query('COMMIT');

        const lessonInfo = await pool.query(
            `SELECT l.*, t.ru_name AS type_name
            FROM lessons l
            LEFT JOIN types_lessons t ON t.id = l.type
            WHERE l.id = $1`,
            [lessonId]
        );

        res.status(201).json({
            success: true,
            message: 'Урок успешно добавлен',
            position: lessonInfo.rows[0]
        });

    } catch (error) {
        await pool.query('ROLLBACK').catch(() => {});
        console.error('Ошибка при добавлении урока:', error);

        res.status(500).json({
            success: false,
            message: 'Внутренняя ошибка сервера'
        });
    }
};

const deleteLesson = async (req, res) => {
    const {id} = req.body;

    try {
        await pool.query('BEGIN');
            await pool.query(`DELETE FROM lessons WHERE id = $1`, [id]);
            await pool.query(`DELETE FROM courses_lessons WHERE id_lesson = $1`, [id]);
            await pool.query(`DELETE FROM lessons_questions WHERE id_lesson = $1`, [id]);
            await pool.query(`DELETE FROM users_lessons WHERE id_lesson = $1`, [id]);
        await pool.query('COMMIT');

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

const lessonInfo = async (req, res) => {
    const { id } = req.params;

    try {
        const result = await pool.query(`SELECT l.*, u.name AS author_name, u.surname AS author_surname FROM lessons l 
            LEFT JOIN users u ON u.id = l.id_author
            WHERE l.id = $1`, [id]);

        const questions = await pool.query(`SELECT q.id, q.question FROM lessons_questions lq
            LEFT JOIN questions q ON lq.id_question = q.id
            WHERE lq.id_lesson = $1
            ORDER BY q.id`, [id]);

        const answers = await pool.query(
            `SELECT id, answer, id_question, correct FROM answers WHERE id_test = $1 ORDER BY id`,
            [id]
        );

        const testQuestions = questions.rows.map((q) => ({
            id: q.id,
            question: q.question,
            answers: answers.rows
                .filter((a) => a.id_question === q.id)
                .map((a) => ({
                    id: a.id,
                    answer: a.answer,
                    correct: a.correct,
                })),
        }));
        
        res.json({
            success: true,
            requests: result.rows,
            questions: questions.rows,
            testQuestions,
        });
    } catch (error) {
        console.log(error);

        res.status(500).json({
            success: false,
            requests: []
        }); 
    }
};

const editLesson = async (req, res) => {
    try {
        const { id, name, score, type, link, author, testQuestions } = req.body;

        if (!id || !name || !score || !type || !author) {
            return res.status(400).json({
                success: false,
                message: 'Поля не были заполнены',
            });
        }

        const existing = await pool.query('SELECT id FROM lessons WHERE id = $1', [id]);

        if (existing.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Урок не найден',
            });
        }

        if (type == 3 && testQuestions) {
            if (!Array.isArray(testQuestions) || testQuestions.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Добавьте хотя бы один вопрос для теста',
                });
            }

            for (const q of testQuestions) {
                if (!q.question || !String(q.question).trim()) {
                    return res.status(400).json({
                        success: false,
                        message: 'Текст вопроса не может быть пустым',
                    });
                }

                const answers = Array.isArray(q.answers) ? q.answers.filter((a) => a.answer && String(a.answer).trim()) : [];
                if (answers.length === 0) {
                    return res.status(400).json({
                        success: false,
                        message: 'У каждого вопроса должен быть хотя бы один ответ',
                    });
                }

                if (!answers.some((a) => a.correct)) {
                    return res.status(400).json({
                        success: false,
                        message: 'У каждого вопроса должен быть хотя бы один верный ответ',
                    });
                }
            }
        }

        let finalLink = null;
        if (type == 1 && link) {
            const idMatch = link.match(/kinescope\.io\/embed\/([a-zA-Z0-9]+)/);
            const videoId = idMatch ? idMatch[1] : null;
            finalLink = videoId || link;
        }

        await pool.query('BEGIN');

        await pool.query(
            `UPDATE lessons SET name = $1, type = $2, link = $3, scores = $4, id_author = $5 WHERE id = $6`,
            [name, type, finalLink, score, author, id]
        );

        await pool.query(`DELETE FROM answers WHERE id_test = $1`, [id]);
        await pool.query(`DELETE FROM lessons_questions WHERE id_lesson = $1`, [id]);
        await pool.query(`DELETE FROM questions WHERE id_test = $1`, [id]);

        if (type == 3 && testQuestions) {
            for (const q of testQuestions) {
                const questionResult = await pool.query(
                    `INSERT INTO questions (question, id_test) VALUES ($1, $2) RETURNING id`,
                    [String(q.question).trim(), id]
                );
                const questionId = questionResult.rows[0].id;

                await pool.query(
                    `INSERT INTO lessons_questions (id_lesson, id_question) VALUES ($1, $2)`,
                    [id, questionId]
                );

                const answers = q.answers.filter((a) => a.answer && String(a.answer).trim());
                for (const a of answers) {
                    await pool.query(
                        `INSERT INTO answers (answer, id_test, id_question, correct) VALUES ($1, $2, $3, $4)`,
                        [String(a.answer).trim(), id, questionId, !!a.correct]
                    );
                }
            }
        }

        await pool.query('COMMIT');

        res.json({
            success: true,
            message: 'Урок успешно обновлён',
        });
    } catch (error) {
        await pool.query('ROLLBACK').catch(() => {});
        console.error('Ошибка при редактировании урока:', error);

        res.status(500).json({
            success: false,
            message: 'Внутренняя ошибка сервера',
        });
    }
};

module.exports = {
    getLessons,
    getAddLessonInfo,
    addLesson,
    deleteLesson,
    lessonInfo,
    editLesson,
};
