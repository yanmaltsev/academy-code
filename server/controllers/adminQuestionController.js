const pool = require('../config/database');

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
            const { search } = req.query;
            let whereClause = '';
            let queryParams = [];

            if (search) {
                whereClause = 'WHERE l.name ILIKE $1 OR q.question ILIKE $1';
                queryParams.push(`%${search.trim()}%`);
            }

            const result = await pool.query(`
                SELECT q.id, q.question, q.image, a.answer, a.correct, a.id as id_answer, l.name, l.id as id_lesson
                FROM questions q
                INNER JOIN answers a ON q.id = a.id_question
                INNER JOIN lessons l ON q.id_test = l.id
                ${whereClause}
                ORDER BY q.id
            `, queryParams);
            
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
        const { changes, deletedQuestionIds = [], newQuestions = [] } = req.body;
        const changesNew = mergeChanges(changes);

        const hasAnswerChanges = changesNew.answers.length > 0;
        const hasQuestionChanges = changesNew.questions.length > 0;
        const hasDeletes = deletedQuestionIds.length > 0;
        const hasNewQuestions = newQuestions.length > 0;

        if (!hasAnswerChanges && !hasQuestionChanges && !hasDeletes && !hasNewQuestions) {
            return res.status(400).json({
                success: false,
                message: 'Не было внесено изменений'
            });
        }

        for (const qId of deletedQuestionIds) {
            await pool.query(`DELETE FROM answers WHERE id_question = $1`, [qId]);
            await pool.query(`DELETE FROM lessons_questions WHERE id_question = $1`, [qId]);
            await pool.query(`DELETE FROM questions WHERE id = $1`, [qId]);
        }

        for (const change of changesNew.questions) {
            if (change.questionText !== null) {
                await pool.query(
                    `UPDATE questions SET question = $1 WHERE id = $2`,
                    [change.questionText, change.questionId]
                );
            }
        }

        for (const nq of newQuestions) {
            if (!nq.question || !String(nq.question).trim()) {
                continue;
            }

            const answers = (nq.answers || []).filter(a => a.answer && String(a.answer).trim());
            if (answers.length === 0) {
                continue;
            }

            const questionResult = await pool.query(
                `INSERT INTO questions (question, id_test) VALUES ($1, $2) RETURNING id`,
                [String(nq.question).trim(), nq.testId]
            );
            const questionId = questionResult.rows[0].id;

            await pool.query(
                `INSERT INTO lessons_questions (id_lesson, id_question) VALUES ($1, $2)`,
                [nq.testId, questionId]
            );

            for (const a of answers) {
                await pool.query(
                    `INSERT INTO answers (answer, id_test, id_question, correct) VALUES ($1, $2, $3, $4)`,
                    [String(a.answer).trim(), nq.testId, questionId, !!a.correct]
                );
            }
        }

        for (const change of changesNew.answers) {
            if (deletedQuestionIds.includes(change.questionId)) {
                continue;
            }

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
    const questionMap = new Map();

    if (!changes || !Array.isArray(changes)) {
        return { answers: [], questions: [] };
    }

    changes.forEach(change => {
        const { answerId, questionId, testId, value, type } = change;

        if (type === 'question') {
            if (typeof questionId === 'string' && questionId.startsWith('new.')) {
                return;
            }

            if (!questionMap.has(questionId)) {
                questionMap.set(questionId, {
                    questionId,
                    testId,
                    questionText: null,
                });
            }

            questionMap.get(questionId).questionText = value;
            return;
        }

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

    return {
        answers: Array.from(mergedMap.values()),
        questions: Array.from(questionMap.values())
    };
}

module.exports = {
    getQuestions,
    editQuestions,
};
