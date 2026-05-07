const pool = require('../config/database');
const { checkUserAccess } = require('../utils/accessCheck');

const getTest = async (req, res) => {
    const { lessonId } = req.params;
    const userId = req.user.id; // Получаем ID пользователя из middleware аутентификации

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

      const testQuery = `SELECT l.id, l.name, l.id_course, l.number, c.name as name_course, c.id_type_user as course_type
                        FROM lessons l
                        LEFT JOIN courses c ON c.id = l.id_course
                        WHERE l.id = $1 AND l.type = 3`;
      const testResult = await pool.query(testQuery, [lessonId]);

      if (testResult.rows.length === 0) {
          return res.status(404).json({
              success: false,
              message: 'Тест не найден'
          });
      }

      const test = testResult.rows[0];
      const courseType = test.course_type;
        
      if (courseType && courseType !== 1 && courseType === userType) {
        hasAccess = true;
      }
      else if (courseType && courseType !== 1 && courseType !== userType){
        hasAccess = false;
      }

      const lessonNumber = parseInt(test.number, 10);
      const isFirstLesson = lessonNumber === 1;

        if (!hasAccess && !isFirstLesson) {
          return res.status(403).json({
            success: false,
            message: 'Доступ ограничен. Оформите подписку для прохождения этого теста.',
            need_subscription: true,
            is_first_lesson: false
          });
        }

        const questionsQuery = `
            SELECT 
              id,
              question
            FROM questions 
            WHERE id_test = $1
            ORDER BY id
        `;

        const questionsResult = await pool.query(questionsQuery, [lessonId]);

        const answersQuery = `
            SELECT 
              id,
              answer,
              id_question,
              correct
            FROM answers 
            WHERE id_test = $1
            ORDER BY id_question, id
        `;

        const answersResult = await pool.query(answersQuery, [lessonId]);

        // Проверяем, есть ли предыдущая попытка
        const previousAttemptQuery = `
            SELECT 
                score, 
                datetime,
                NOW()::time as u,
                CURRENT_DATE + TIME '05:00' as a,
                CURRENT_DATE - INTERVAL '1 day' + TIME '05:00' as b,
                CASE
                  WHEN NOW()::time >= TIME '05:00' AND datetime >= CURRENT_DATE + TIME '05:00'
                    THEN attempt
                  WHEN NOW()::time < TIME '05:00' AND datetime >= (CURRENT_DATE - INTERVAL '1 day' + TIME '05:00') AND datetime < (CURRENT_DATE + TIME '05:00')
                    THEN attempt 
                  ELSE 0
                END as attempt
            FROM users_lessons 
            WHERE id_user = $1 AND id_lesson = $2
            ORDER BY datetime DESC
            LIMIT 1;
        `;
        const previousAttemptResult = await pool.query(previousAttemptQuery, [userId, lessonId]);
        console.log("---");
        console.log(previousAttemptResult.rows[0]);

        const previousAttempt = previousAttemptResult.rows.length > 0 ? previousAttemptResult.rows[0] : null;

        res.json({
            success: true,
            test: test,
            questions: questionsResult.rows,
            answers: answersResult.rows,
            previousAttempt: previousAttempt
        });

    } catch (error) {
        console.error('Ошибка получения теста:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера при получении теста'
        });
    }
};

const submitTest = async (req, res) => {
  const { lessonId } = req.params;
  const { answers } = req.body;
  const userId = req.user.id;

  try {
    // Получаем все вопросы теста с их правильными ответами
    const questionsQuery = `
      SELECT q.id, a.id as answer_id, a.correct 
      FROM questions q
      LEFT JOIN answers a ON a.id_question = q.id AND a.id_test = q.id_test
      WHERE q.id_test = $1
      ORDER BY q.id, a.id
    `;
    const questionsResult = await pool.query(questionsQuery, [lessonId]);
    
    if (questionsResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Вопросы для теста не найдены'
      });
    }

    // Группируем ответы по вопросам
    const questionsMap = new Map();
    questionsResult.rows.forEach(row => {
      if (!questionsMap.has(row.id)) {
        questionsMap.set(row.id, {
          questionId: row.id,
          correctAnswers: []
        });
      }
      if (row.correct && row.answer_id) {
        questionsMap.get(row.id).correctAnswers.push(row.answer_id);
      }
    });

    const questions = Array.from(questionsMap.values());
    let correctAnswersCount = 0;
    let detailedResults = {};

    // Проверяем каждый вопрос
    for (const question of questions) {
      const userAnswerIds = answers[question.questionId];
      const correctAnswerIds = question.correctAnswers;
      
      let isCorrect = false;
      
      // Преобразуем userAnswerIds в массив, если это не массив
      const userAnswersArray = Array.isArray(userAnswerIds) 
        ? userAnswerIds 
        : (userAnswerIds ? [userAnswerIds] : []);
      
      // Сортируем для сравнения
      const sortedUserAnswers = [...userAnswersArray].sort();
      const sortedCorrectAnswers = [...correctAnswerIds].sort();
      
      // Проверяем совпадение массивов
      if (sortedUserAnswers.length === sortedCorrectAnswers.length &&
          sortedUserAnswers.every((val, index) => val === sortedCorrectAnswers[index])) {
        isCorrect = true;
        correctAnswersCount++;
      }
      
      detailedResults[question.questionId] = {
        isCorrect,
        userAnswers: userAnswersArray,
        correctAnswers: correctAnswerIds
      };
    }

    const totalQuestions = questions.length;
    const percentage = Math.round((correctAnswersCount / totalQuestions) * 100);

    // Проверяем, существует ли уже запись в users_lessons
    const checkExistingQuery = `
      SELECT id, attempt, datetime FROM users_lessons 
      WHERE id_user = $1 AND id_lesson = $2
    `;
    const existingResult = await pool.query(checkExistingQuery, [userId, lessonId]);

    let previousAttempt = null;
    if (existingResult.rows.length > 0) {
      // Обновляем существующую запись
      const updateQuery = `
        UPDATE users_lessons 
        SET 
          score = $1,
          datetime = CURRENT_TIMESTAMP,
          attempt = CASE 
            WHEN NOW()::time >= TIME '05:00' AND datetime >= CURRENT_DATE + TIME '05:00' AND attempt < 3
              THEN attempt + 1
            WHEN NOW()::time < TIME '05:00' AND datetime >= (CURRENT_DATE - INTERVAL '1 day' + TIME '05:00') AND datetime < (CURRENT_DATE + TIME '05:00') AND attempt < 3
              THEN attempt + 1
            ELSE 1
          END
        WHERE id_user = $2 AND id_lesson = $3
        RETURNING attempt, score, datetime;
      `;
      previousAttempt = await pool.query(updateQuery, [correctAnswersCount, userId, lessonId]);
    } else {
      // Создаем новую запись
      const insertQuery = `
        INSERT INTO users_lessons (id_user, id_lesson, score, attempt)
        VALUES ($1, $2, $3, 1)
        RETURNING attempt, score, datetime;
      `;
      previousAttempt = await pool.query(insertQuery, [userId, lessonId, correctAnswersCount]);
    }

    res.json({
      success: true,
      results: {
        correctAnswers: correctAnswersCount,
        totalQuestions: totalQuestions,
        percentage: percentage,
        detailedResults: detailedResults
      },
      previousAttempt: previousAttempt.rows[0]
    });

  } catch (error) {
    console.error('Ошибка проверки теста:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при проверке теста'
    });
  }
};

module.exports = {
  getTest,
  submitTest
};