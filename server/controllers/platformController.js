const pool = require('../config/database');

const sendFeedback = async (req, res) => {
    const userId = req.user.id;
    const { feedback, type = 1 } = req.body;

    const trimmedFeedback = feedback.trim();

    if (trimmedFeedback === '') {
        return res.status(400).json({
            success: false,
            message: 'Текст не может быть пустым'
        });
    }

    if (trimmedFeedback.length > 2000) {
        return res.status(400).json({
            success: false,
            message: 'Текст не должен превышать 2000 символов'
        });
    }

    // Проверяем допустимые типы (только 1 или 2)
    const validTypes = [1, 2];
    const feedbackType = parseInt(type);
    
    if (!validTypes.includes(feedbackType)) {
        return res.status(400).json({
            success: false,
            message: 'Недопустимый тип обратной связи'
        });
    }

    try {
        const insertQuery = `
        INSERT INTO feedback (id_user, feedback, type)
        VALUES ($1, $2, $3)
        RETURNING id`;

        const result = await pool.query(insertQuery, [userId, trimmedFeedback, feedbackType]);

        res.json({
            success: true,
            message: 'Обратная связь успешно сохранена',
            feedbackId: result.rows[0].id
        });
    } catch (error) {
        console.error('Ошибка сохранения обратной связи:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера при сохранении обратной связи'
        });
    }
};

// Получаем страницы
const getPages = async (req, res) => {
  try {
    const query = `
      SELECT id, name 
      FROM pages 
      ORDER BY id
    `;

    const result = await pool.query(query);

    res.json({
      success: true,
      pages: result.rows
    });

  } catch (error) {
    console.error('Ошибка получения страниц:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при получении страниц'
    });
  }
};

const getAvtokratiyaCounts = async (req, res) => {
  try {
    const queryMaterials = `
      SELECT 
        COUNT(CASE WHEN id_category = 1 THEN 1 END) as fm_count,
        COUNT(CASE WHEN id_category = 2 THEN 1 END) as materials_count,
        COUNT(CASE WHEN id_category = 3 THEN 1 END) as books_count
      FROM avtokratiya_materials
    `;

    const resultMaterials = await pool.query(queryMaterials);

    const queryCourses = `
      SELECT 
        COUNT(CASE WHEN cp.id_position = 1 THEN 1 END) as courses_count
      FROM courses c
      LEFT JOIN courses_positions cp ON cp.id_course = c.id
    `;

    const resultCourses = await pool.query(queryCourses);

    const queryLessons = `
      SELECT 
        COUNT(CASE WHEN id_category = 2 THEN 1 END) as masterclass_count,
        COUNT(CASE WHEN id_category = 3 THEN 1 END) as live_count,
        COUNT(CASE WHEN id_category = 4 THEN 1 END) as analysis_count,
        COUNT(CASE WHEN id_category = 5 THEN 1 END) as lectures_count
      FROM lessons
    `;

    const resultLessons = await pool.query(queryLessons);

    res.json({
      success: true,
      counts: {
        fm: parseInt(resultMaterials.rows[0]?.fm_count) || 0,
        courses: parseInt(resultCourses.rows[0]?.courses_count) || 0,
        masterclass: parseInt(resultLessons.rows[0]?.masterclass_count) || 0,
        live: parseInt(resultLessons.rows[0]?.live_count) || 0,
        analysis: parseInt(resultLessons.rows[0]?.analysis_count) || 0,
        materials: parseInt(resultMaterials.rows[0]?.materials_count) || 0,
        books: parseInt(resultMaterials.rows[0]?.books_count) || 0,
        lectures: parseInt(resultLessons.rows[0]?.lectures_count) || 0
      }
    });

  } catch (error) {
    console.error('Ошибка получения количества материалов:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при получении количества материалов'
    });
  }
};

module.exports = {
    sendFeedback,
    getPages,
    getAvtokratiyaCounts
};