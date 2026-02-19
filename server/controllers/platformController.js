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

module.exports = {
    sendFeedback,
    getPages
};