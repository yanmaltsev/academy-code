const pool = require('../config/database');
const { checkUserAccess } = require('../utils/accessCheck');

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
        (
          SELECT COUNT(DISTINCT (name, id_author, description))
          FROM lessons
          WHERE id_category = 5
        ) as lectures_count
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

const getLatestContent = async (req, res) => {
  try {
    const userId = req.user.id;

    // Проверяем доступ
    const hasAccess = await checkUserAccess(userId);

    // Получаем последние 10 записей из lessons (исключая id_category = 1)
    let lessonsQuery = `
      SELECT 
          'lesson' as type,
          l.id,
          l.name,
          l.description,
          l.id_category,
          l.date,
          c.name as category_name,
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
      LEFT JOIN types_category_lessons c ON c.id = l.id_category
      WHERE l.id_category != 1
      ORDER BY l.date DESC
      LIMIT 10
    `;

    // Получаем последние 10 записей из avtokratiya_materials
    let materialsQuery = `
      SELECT 
          'material' as type,
          am.id,
          am.name,
          am.description,
          am.id_category,
          am.date,
          mc.ru_name as category_name,
          COALESCE(
            (
              SELECT ARRAY_AGG(h.name ORDER BY h.number)
              FROM avtokratiya_materials_hashtags amh
              JOIN hashtags h ON amh.id_hashtag = h.id
              WHERE amh.id_material = am.id
            ),
            '{}'
          ) as hashtags
      FROM avtokratiya_materials am
      LEFT JOIN types_avtokratiya_materials mc ON mc.id = am.id_category
      ORDER BY am.date DESC
      LIMIT 10
    `;

    if (!hasAccess) {
      lessonsQuery = `
        SELECT DISTINCT ON (l.id_category)
            'lesson' as type,
            l.id,
            l.name,
            l.description,
            l.id_category,
            l.date,
            c.name as category_name,
            TO_CHAR(l.date, 'DD.MM.YYYY') as formatted_date,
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
        LEFT JOIN types_category_lessons c ON c.id = l.id_category
        WHERE l.id_category != 1
        ORDER BY l.id_category, l.date ASC
      `;

      materialsQuery = `
        SELECT DISTINCT ON (am.id_category)
            'material' as type,
            am.id,
            am.name,
            am.description,
            am.id_category,
            am.date,
            mc.ru_name as category_name,
            TO_CHAR(am.date, 'DD.MM.YYYY') as formatted_date,
            COALESCE(
              (
                SELECT ARRAY_AGG(h.name ORDER BY h.number)
                FROM avtokratiya_materials_hashtags amh
                JOIN hashtags h ON amh.id_hashtag = h.id
                WHERE amh.id_material = am.id
              ),
              '{}'
            ) as hashtags
        FROM avtokratiya_materials am
        LEFT JOIN types_avtokratiya_materials mc ON mc.id = am.id_category
        ORDER BY am.id_category, am.date ASC
      `;
    }

    const [lessonsResult, materialsResult] = await Promise.all([
      pool.query(lessonsQuery),
      pool.query(materialsQuery)
    ]);

    let allContent = [
      ...lessonsResult.rows,
      ...materialsResult.rows
    ];

    allContent.sort((a, b) => new Date(b.date) - new Date(a.date));

    const latestContent = allContent.slice(0, 10);

    res.json({
      success: true,
      content: latestContent,
      has_access: hasAccess
    });

  } catch (error) {
    console.error('Ошибка получения последних записей:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при получении последних записей'
    });
  }
};

const getTags = async (req, res) => {
  try {
    const query = `
      SELECT id, name, number
      FROM hashtags 
      ORDER BY number
    `;

    const result = await pool.query(query);

    res.json({
      success: true,
      tags: result.rows
    });

  } catch (error) {
    console.error('Ошибка получения тегов:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при получении тегов'
    });
  }
};

module.exports = {
    sendFeedback,
    getPages,
    getAvtokratiyaCounts,
    getLatestContent,
    getTags
};