const pool = require('../config/database');
const { checkUserAccess } = require('../utils/accessCheck');

const getCourses = async (req, res) => {
  const { search, positions, positionFilter, page = 1, limit = 12, favorites = 'false', businessType, tags } = req.query;
  const userId = req.user.id;
  const offset = (parseInt(page) - 1) * parseInt(limit);
  const showOnlyFavorites = favorites === 'true';

  try {
    // Получаем информацию о пользователе (id_type)
    const userTypeQuery = `
      SELECT id_type 
      FROM users 
      WHERE id = $1
    `;
    
    const userTypeResult = await pool.query(userTypeQuery, [userId]);
    const userType = userTypeResult.rows[0]?.id_type || null;
    
    // Проверяем, является ли пользователь LPR
    const checkLPRQuery = `
      SELECT EXISTS(
        SELECT 1 FROM users_positions up
        JOIN positions p ON up.id_position = p.id
        WHERE up.id_user = $1 AND p.name IN ('lpr', 'expert')
      ) as is_lpr
    `;
    
    const lprResult = await pool.query(checkLPRQuery, [userId]);
    const isLPR = lprResult.rows[0]?.is_lpr || false;

    // Получаем избранные курсы пользователя
    let favoriteCourseIds = [];
    if (showOnlyFavorites) {
      const favResult = await pool.query(
        `SELECT id_course FROM users_favorite_courses WHERE id_user = $1`,
        [userId]
      );
      favoriteCourseIds = favResult.rows.map(row => row.id_course);
      
      if (favoriteCourseIds.length === 0) {
        return res.json({
          success: true,
          courses: [],
          pagination: {
            currentPage: parseInt(page),
            totalPages: 0,
            totalItems: 0,
            itemsPerPage: parseInt(limit),
            hasNextPage: false,
            hasPrevPage: false
          }
        });
      }
    }

    // Формируем условие фильтрации по типу пользователя
    let userTypeCondition = '';
    if (userType === 1) {
      userTypeCondition = ` AND c.id_type_user = 1`;
    } else if (userType !== null) {
      userTypeCondition = ` AND (c.id_type_user = 1 OR c.id_type_user = ${userType})`;
    }

    // Добавляем поле для сортировки: сначала совпадающие с типом пользователя, потом остальные
    let orderByCondition = '';
    if (userType !== null && userType !== 1) {
      // Сортируем: сначала курсы с id_type_user = userType, потом с id_type_user = 1, потом остальные
      orderByCondition = ` ORDER BY 
        CASE 
          WHEN c.id_type_user = ${userType} THEN 1
          WHEN c.id_type_user = 1 THEN 2
          ELSE 3
        END,
        c.date DESC, 
        c.id DESC`;
    } else {
      orderByCondition = ` ORDER BY c.date DESC, c.id DESC`;
    }

    let coursesQuery;
    let queryParams = [];
    let paramCounter = 1;

    if (isLPR || positionFilter === 'lpr') {
      // Основной запрос для LPR
      let baseQuery = `
        SELECT 
          c.id,
          c.name,
          c.description,
          TO_CHAR(c.date, 'YYYY') as year,
          c.date,
          c.id_type_user,
          tu.name as type_user_name,
          tu.color as type_user_color,
          tu.font_style as type_user_font_style,
          (
            SELECT COUNT(*) 
            FROM lessons l 
            WHERE l.id_course = c.id AND l.type = 1
          ) as lessons_count,
          (
            SELECT COALESCE(
              ROUND(
                (SUM(EXTRACT(EPOCH FROM l.duration)) / 3600.0) * 2
              ) / 2, 
              0
            )
            FROM lessons l 
            WHERE l.id_course = c.id
          ) as total_hours,
          (
            SELECT COALESCE(SUM(scores), 0)
            FROM lessons l 
            WHERE l.id_course = c.id
          ) as total_scores,
          (
            SELECT COALESCE(
              ARRAY_AGG(
                json_build_object(
                  'id', id,
                  'name', name,
                  'scores', scores,
                  'duration', EXTRACT(EPOCH FROM duration)
                )
              ),
              ARRAY[]::json[]
            )
            FROM lessons l 
            WHERE l.id_course = c.id
          ) as lessons,
          COALESCE(
            (
              SELECT ARRAY_AGG(DISTINCT tb.name)
              FROM courses_business cb
              JOIN types_business tb ON cb.id_business = tb.id
              WHERE cb.id_course = c.id
            ),
            ARRAY[]::text[]
          ) as types_business,
          COALESCE(
            (
              SELECT ARRAY_AGG(DISTINCT p.id)
              FROM courses_positions cp
              JOIN positions p ON cp.id_position = p.id
              WHERE cp.id_course = c.id
            ),
            ARRAY[]::integer[]
          ) as course_positions,
          COALESCE(
            (
              SELECT ARRAY_AGG(DISTINCT p.ru_name)
              FROM courses_positions cp
              JOIN positions p ON cp.id_position = p.id
              WHERE cp.id_course = c.id
            ),
            ARRAY[]::text[]
          ) as positions_names,
          CASE 
            WHEN (
              SELECT COUNT(*) 
              FROM courses_business 
              WHERE id_course = c.id
            ) = 1 THEN
              CASE 
                WHEN (
                  SELECT id_business 
                  FROM courses_business 
                  WHERE id_course = c.id 
                  LIMIT 1
                ) = 1 THEN 'Магазины'
                WHEN (
                  SELECT id_business 
                  FROM courses_business 
                  WHERE id_course = c.id 
                  LIMIT 1
                ) = 2 THEN 'Автосервисы'
                ELSE 'Другой тип бизнеса'
              END
            ELSE 'Все'
          END as business_type,
          true as has_access
        FROM courses c
        LEFT JOIN types_users tu ON c.id_type_user = tu.id
        WHERE 1=1
        ${userTypeCondition}
      `;

      let baseCountQuery = `SELECT COUNT(*) as total FROM courses c WHERE 1=1 ${userTypeCondition}`;

      // Добавляем фильтр positionFilter
      if (positionFilter === 'lpr') {
        const condition = ` AND EXISTS (
          SELECT 1 FROM courses_positions cp 
          WHERE cp.id_course = c.id AND cp.id_position IN (1, 6)
        )`;
        baseQuery += condition;
        baseCountQuery += condition;
      } else if (positionFilter === 'other') {
        const condition = ` AND EXISTS (
          SELECT 1 FROM courses_positions cp 
          WHERE cp.id_course = c.id AND cp.id_position NOT IN (1, 6)
        )`;
        baseQuery += condition;
        baseCountQuery += condition;
      }
  
      // Добавляем фильтр по должностям
      if (positions && positions.length > 0 && positionFilter === 'other') {
        const positionIds = Array.isArray(positions) ? positions : [positions];
        const condition = ` AND EXISTS (
          SELECT 1 FROM courses_positions cp 
          WHERE cp.id_course = c.id AND cp.id_position = ANY($${paramCounter})
        )`;
        baseQuery += condition;
        baseCountQuery += condition;
        queryParams.push(positionIds);
        paramCounter++;
      }
  
      // Добавляем условие поиска
      if (search && search.trim()) {
        const searchTerm = `%${search.toLowerCase()}%`;
        const condition = ` AND (
          LOWER(c.name) LIKE $${paramCounter} OR 
          LOWER(c.description) LIKE $${paramCounter} OR
          EXISTS (
            SELECT 1 FROM lessons l2 
            WHERE l2.id_course = c.id AND LOWER(l2.name) LIKE $${paramCounter}
          )
        )`;
        baseQuery += condition;
        baseCountQuery += condition;
        queryParams.push(searchTerm);
        paramCounter++;
      }

      // Добавляем фильтр по типу бизнеса
      if (businessType && businessType !== '') {
        const condition = ` AND EXISTS (
          SELECT 1 FROM courses_business cb
          JOIN types_business tb ON cb.id_business = tb.id
          WHERE cb.id_course = c.id AND tb.name = $${paramCounter}
        )`;
        baseQuery += condition;
        baseCountQuery += condition;
        queryParams.push(businessType);
        paramCounter++;
      }

      if (tags && tags.length > 0) {
        const tagIds = Array.isArray(tags) ? tags : [tags];
        const condition = ` AND EXISTS (
          SELECT 1 FROM courses_hashtags ch
          WHERE ch.id_course = c.id AND ch.id_hashtag = ANY($${paramCounter})
        )`;
        baseQuery += condition;
        baseCountQuery += condition;
        queryParams.push(tagIds);
        paramCounter++;
      }

      // Добавляем условие избранного
      if (showOnlyFavorites && favoriteCourseIds.length > 0) {
        const favCondition = ` AND c.id = ANY($${paramCounter})`;
        baseQuery += favCondition;
        baseCountQuery += favCondition;
        queryParams.push(favoriteCourseIds);
        paramCounter++;
      }

      // Получаем общее количество
      const countResult = await pool.query(baseCountQuery, queryParams);
      const totalCount = parseInt(countResult.rows[0]?.total) || 0;
      const totalPages = Math.ceil(totalCount / parseInt(limit));

      // Добавляем пагинацию с новой сортировкой
      coursesQuery = baseQuery + orderByCondition + ` LIMIT $${paramCounter} OFFSET $${paramCounter + 1}`;
      queryParams.push(parseInt(limit), offset);
      
      const coursesResult = await pool.query(coursesQuery, queryParams);

      return res.json({
        success: true,
        courses: coursesResult.rows,
        pagination: {
          currentPage: parseInt(page),
          totalPages: totalPages,
          totalItems: totalCount,
          itemsPerPage: parseInt(limit),
          hasNextPage: parseInt(page) < totalPages,
          hasPrevPage: parseInt(page) > 1
        }
      });
      
    } else {
      // Запрос для сотрудников
      let baseQuery = `
        SELECT 
          c.id,
          c.name,
          c.description,
          TO_CHAR(c.date, 'YYYY') as year,
          c.date,
          c.id_type_user,
          tu.name as type_user_name,
          tu.color as type_user_color,
          tu.font_style as type_user_font_style,
          (
            SELECT COUNT(*) 
            FROM lessons l 
            WHERE l.id_course = c.id AND l.type = 1
          ) as lessons_count,
          (
            SELECT COALESCE(
              ROUND(
                (SUM(EXTRACT(EPOCH FROM l.duration)) / 3600.0) * 2
              ) / 2, 
              0
            )
            FROM lessons l 
            WHERE l.id_course = c.id
          ) as total_hours,
          (
            SELECT COALESCE(SUM(scores), 0)
            FROM lessons l 
            WHERE l.id_course = c.id
          ) as total_scores,
          (
            SELECT COALESCE(
              ARRAY_AGG(
                json_build_object(
                  'id', l.id,
                  'name', l.name,
                  'scores', l.scores,
                  'duration', EXTRACT(EPOCH FROM l.duration),
                  'user_score', COALESCE(ul.score, 0)
                )
              ),
              ARRAY[]::json[]
            )
            FROM lessons l 
            LEFT JOIN users_lessons ul ON l.id = ul.id_lesson AND ul.id_user = $${paramCounter} AND ul.datetime IS NOT NULL
            WHERE l.id_course = c.id
          ) as lessons,
          COALESCE(
            (
              SELECT ARRAY_AGG(DISTINCT tb.name)
              FROM courses_business cb
              JOIN types_business tb ON cb.id_business = tb.id
              WHERE cb.id_course = c.id
            ),
            ARRAY[]::text[]
          ) as types_business,
          COALESCE(
            (
              SELECT ARRAY_AGG(DISTINCT p.id)
              FROM courses_positions cp
              JOIN positions p ON cp.id_position = p.id
              WHERE cp.id_course = c.id
            ),
            ARRAY[]::integer[]
          ) as course_positions,
          COALESCE(
            (
              SELECT ARRAY_AGG(DISTINCT p.ru_name)
              FROM courses_positions cp
              JOIN positions p ON cp.id_position = p.id
              WHERE cp.id_course = c.id
            ),
            ARRAY[]::text[]
          ) as positions_names,
          CASE 
            WHEN (
              SELECT COUNT(*) 
              FROM courses_business 
              WHERE id_course = c.id
            ) = 1 THEN
              CASE 
                WHEN (
                  SELECT id_business 
                  FROM courses_business 
                  WHERE id_course = c.id 
                  LIMIT 1
                ) = 1 THEN 'Магазины'
                WHEN (
                  SELECT id_business 
                  FROM courses_business 
                  WHERE id_course = c.id 
                  LIMIT 1
                ) = 2 THEN 'Автосервисы'
                ELSE 'Другой тип бизнеса'
              END
            ELSE 'Все'
          END as business_type,
          true as has_access
        FROM courses c
        LEFT JOIN types_users tu ON c.id_type_user = tu.id
        INNER JOIN users_courses uc ON c.id = uc.id_course
        WHERE uc.id_user = $${paramCounter}
        AND EXISTS (
          SELECT 1 
          FROM courses_positions cp 
          WHERE cp.id_course = c.id 
          AND cp.id_position IN (
            SELECT up.id_position 
            FROM users_positions up 
            WHERE up.id_user = $${paramCounter}
          )
        )
        ${userTypeCondition}
      `;
      
      let baseCountQuery = `
        SELECT COUNT(*) as total
        FROM courses c
        INNER JOIN users_courses uc ON c.id = uc.id_course
        WHERE uc.id_user = $1
        AND EXISTS (
          SELECT 1 
          FROM courses_positions cp 
          WHERE cp.id_course = c.id 
          AND cp.id_position IN (
            SELECT up.id_position 
            FROM users_positions up 
            WHERE up.id_user = $1
          )
        )
        ${userTypeCondition}
      `;
      
      queryParams.push(userId);
      let countParams = [userId];
      let countParamCounter = 2;

      // Добавляем фильтр по должностям
      if (positions && positions.length > 0) {
        const positionIds = Array.isArray(positions) ? positions : [positions];
        const condition = ` AND EXISTS (
          SELECT 1 FROM courses_positions cp 
          WHERE cp.id_course = c.id AND cp.id_position = ANY($${countParamCounter})
        )`;
        baseQuery += condition;
        baseCountQuery += condition;
        queryParams.push(positionIds);
        countParams.push(positionIds);
        countParamCounter++;
      }
      
      // Добавляем условие поиска
      if (search && search.trim()) {
        const searchTerm = `%${search.toLowerCase()}%`;
        const condition = ` AND (
          LOWER(c.name) LIKE $${countParamCounter} OR 
          LOWER(c.description) LIKE $${countParamCounter} OR
          EXISTS (
            SELECT 1 FROM lessons l2 
            WHERE l2.id_course = c.id AND LOWER(l2.name) LIKE $${countParamCounter}
          )
        )`;
        baseQuery += condition;
        baseCountQuery += condition;
        queryParams.push(searchTerm);
        countParams.push(searchTerm);
        countParamCounter++;
      }

      // Добавляем фильтр по типу бизнеса
      if (businessType && businessType !== '') {
        const condition = ` AND EXISTS (
          SELECT 1 FROM courses_business cb
          JOIN types_business tb ON cb.id_business = tb.id
          WHERE cb.id_course = c.id AND tb.name = $${countParamCounter}
        )`;
        baseQuery += condition;
        baseCountQuery += condition;
        queryParams.push(businessType);
        countParams.push(businessType);
        countParamCounter++;
      }

      if (tags && tags.length > 0) {
        const tagIds = Array.isArray(tags) ? tags : [tags];
        const condition = ` AND EXISTS (
          SELECT 1 FROM courses_hashtags ch
          WHERE ch.id_course = c.id AND ch.id_hashtag = ANY($${countParamCounter})
        )`;
        baseQuery += condition;
        baseCountQuery += condition;
        queryParams.push(tagIds);
        countParams.push(tagIds);
        countParamCounter++;
      }

      // Добавляем условие избранного
      if (showOnlyFavorites && favoriteCourseIds.length > 0) {
        const favCondition = ` AND c.id = ANY($${countParamCounter})`;
        baseQuery += favCondition;
        baseCountQuery += favCondition;
        queryParams.push(favoriteCourseIds);
        countParams.push(favoriteCourseIds);
        countParamCounter++;
      }

      // Получаем общее количество
      const countResult = await pool.query(baseCountQuery, countParams);
      const totalCount = parseInt(countResult.rows[0]?.total) || 0;
      const totalPages = Math.ceil(totalCount / parseInt(limit));

      // Добавляем пагинацию с новой сортировкой
      coursesQuery = baseQuery + orderByCondition + ` LIMIT $${queryParams.length + 1} OFFSET $${queryParams.length + 2}`;
      queryParams.push(parseInt(limit), offset);
      
      const coursesResult = await pool.query(coursesQuery, queryParams);

      res.json({
        success: true,
        courses: coursesResult.rows,
        pagination: {
          currentPage: parseInt(page),
          totalPages: totalPages,
          totalItems: totalCount,
          itemsPerPage: parseInt(limit),
          hasNextPage: parseInt(page) < totalPages,
          hasPrevPage: parseInt(page) > 1
        }
      });
    }

  } catch (error) {
    console.error('Ошибка получения курсов:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при получении курсов'
    });
  }
};

const getCourseWithLessons = async (req, res) => {
  const { courseId } = req.params;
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
    
    // Получаем данные курса
    const courseQuery = `SELECT c.id,
                          c.name,
                          c.description,
                          TO_CHAR(c.date, 'YYYY') as year,
                          c.id_type_user,
                          COUNT(CASE WHEN l.type = 1 THEN 1 END) as lessons_count,
                          COALESCE(SUM(EXTRACT(EPOCH FROM l.duration)), 0) as total_seconds,
                          ARRAY(
                            SELECT 
                              CASE cb.id_business
                                WHEN 1 THEN 'Магазин автозапчастей'
                                WHEN 2 THEN 'Автосервисы'
                                ELSE 'Другой тип бизнеса'
                              END
                            FROM courses_business cb
                            WHERE cb.id_course = c.id
                          ) as business_types
                          FROM courses c
                          LEFT JOIN lessons l ON c.id = l.id_course
                          WHERE c.id = $1
                          GROUP BY c.id`;
    const courseResult = await pool.query(courseQuery, [courseId]);

    if (courseResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Курс не найден'
      });
    }

    const course = courseResult.rows[0];

    const courseType = course.id_type_user;
    if (courseType && courseType !== 1 && courseType === userType) {
      hasAccess = true;
    }
    else if (courseType && courseType !== 1 && courseType !== userType){
      hasAccess = false;
    }

    const roundToHalfHour = (seconds) => {
      const hours = seconds / 3600;
      return Math.round(hours * 2) / 2;
    };

    // Получаем дополнительные материалы
    const materialsQuery = `SELECT id
                          FROM additional_materials_courses
                          WHERE id_course = $1`;
    const materialsResult = await pool.query(materialsQuery, [courseId]);

    // Получаем модули курса
    const modulesQuery = `
      SELECT 
        id,
        description
      FROM modules
      WHERE id_course = $1
    `;
    
    const modulesResult = await pool.query(modulesQuery, [courseId]);
    const modules = modulesResult.rows;

    // Получаем уроки курса с типами и информацией о доступе
    const lessonsQuery = `
      SELECT 
        l.id,
        l.name,
        l.type,
        l.number,
        l.link,
        l.id_course,
        l.duration,
        l.id_module,
        l.scores,
        l.id_category,
        tl.ru_name as type_name,
        COUNT(q.id) as questions_count
      FROM lessons l
      LEFT JOIN types_lessons tl ON l.type = tl.id
      LEFT JOIN questions q ON l.id = q.id_test AND l.type = 3
      WHERE l.id_course = $1
      GROUP BY l.id, l.name, l.type, l.link, l.id_course, l.duration, l.scores, tl.ru_name, l.number, l.id_module, l.id_category
      ORDER BY l.number
    `;

    const lessonsResult = await pool.query(lessonsQuery, [courseId]);
    
    // Добавляем disabled для уроков, если нет доступа
    let lessons = lessonsResult.rows;
    
    if (!hasAccess) {
      lessons = lessons.map(lesson => ({
        ...lesson,
        disabled: lesson.number !== 1 // Только первый урок (number = 1) доступен
      }));
    } else {
      lessons = lessons.map(lesson => ({
        ...lesson,
        disabled: false // При наличии доступа все уроки доступны
      }));
    }

    // Группируем уроки по модулям
    const lessonsByModule = {};
    lessons.forEach(lesson => {
      const moduleId = lesson.id_module || 1;
      if (!lessonsByModule[moduleId]) {
        lessonsByModule[moduleId] = [];
      }
      lessonsByModule[moduleId].push(lesson);
    });

    res.json({
      success: true,
      course: {
        id: course.id,
        name: course.name,
        description: course.description,
        year: course.year,
        image: course.image,
        lessons_count: parseInt(course.lessons_count) || 0,
        duration: roundToHalfHour(course.total_seconds),
        business_types: course.business_types
      },
      materials: materialsResult.rows,
      modules: modules,
      lessonsByModule: lessonsByModule,
      has_full_access: hasAccess
    });

  } catch (error) {
    console.error('Ошибка получения курса:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при получении курса'
    });
  }
};

const getCourseInfo = async (req, res) => {
  const { courseId } = req.params;
  const userId = req.user.id;

  try {
    // Получаем данные курса
    const courseQuery = `SELECT c.id,
                          c.name,
                          c.description,
                          TO_CHAR(c.date, 'YYYY') as year,
                          COUNT(CASE WHEN l.type = 1 THEN 1 END) as lessons_count,
                          COALESCE(SUM(EXTRACT(EPOCH FROM l.duration)), 0) as total_seconds,
                          ARRAY(
                            SELECT 
                              CASE cb.id_business
                                WHEN 1 THEN 'Магазины'
                                WHEN 2 THEN 'Автосервисы'
                                ELSE 'Другой тип бизнеса'
                              END
                            FROM courses_business cb
                            WHERE cb.id_course = c.id
                          ) as business_types,
                          (
                            SELECT COALESCE(SUM(scores), 0)
                            FROM lessons l 
                            WHERE l.id_course = c.id
                          ) as total_scores,
                          (
                            SELECT COALESCE(SUM(ul.score), 0)
                            FROM lessons l 
                            LEFT JOIN users_lessons ul ON l.id = ul.id_lesson AND ul.id_user = $2 AND ul.datetime IS NOT NULL
                            WHERE l.id_course = c.id
                          ) as earned_scores,
                          ARRAY(
                            SELECT h.name
                            FROM courses_hashtags ch
                            JOIN hashtags h ON ch.id_hashtag = h.id
                            WHERE ch.id_course = c.id
                            ORDER BY h.number
                          ) as hashtags
                        FROM courses c
                        LEFT JOIN lessons l ON c.id = l.id_course
                        WHERE c.id = $1
                        GROUP BY c.id`;
    const courseResult = await pool.query(courseQuery, [courseId, userId]);

    if (courseResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Курс не найден'
      });
    }

    const course = courseResult.rows[0];
    const roundToHalfHour = (seconds) => {
      const hours = seconds / 3600;
      return Math.round(hours * 2) / 2;
    };

    // Получаем авторов из уроков курса
    const authorsQuery = `
      SELECT DISTINCT
        u.id as author_id,
        u.name as author_name,
        u.surname as author_surname,
        u.description as author_description
      FROM lessons l
      JOIN users u ON l.id_author = u.id
      WHERE l.id_course = $1
      ORDER BY u.id
    `;
    
    const authorsResult = await pool.query(authorsQuery, [courseId]);
    
    // Формируем массив авторов
    const authors = authorsResult.rows.map(author => ({
      id: author.author_id,
      name: `${author.author_name} ${author.author_surname}`,
      description: author.author_description
    }));

    // Получаем последний пройденный урок
    const lastLessonQuery = `
      SELECT l.*
      FROM lessons l
      JOIN users_lessons ul ON l.id = ul.id_lesson
      WHERE l.id_course = $1 AND ul.id_user = $2
      ORDER BY ul.datetime DESC
      LIMIT 1
    `;

    const lastLessonResult = await pool.query(lastLessonQuery, [courseId, userId]);
    let currentLesson = null;

    if (lastLessonResult.rows.length > 0) {
      // Пользователь проходил уроки - берем последний пройденный
      currentLesson = lastLessonResult.rows[0];
    } else {
      // Пользователь не проходил уроки - берем первый урок курса
      const firstLessonQuery = `
        SELECT *
        FROM lessons
        WHERE id_course = $1
        ORDER BY number ASC
        LIMIT 1
      `;
      
      const firstLessonResult = await pool.query(firstLessonQuery, [courseId]);
      if (firstLessonResult.rows.length > 0) {
        currentLesson = firstLessonResult.rows[0];
      }
    }

    res.json({
      success: true,
      course: {
        id: course.id,
        name: course.name,
        description: course.description,
        year: course.year,
        image: course.image,
        hashtags: course.hashtags,
        lessons_count: parseInt(course.lessons_count) || 0,
        duration: roundToHalfHour(course.total_seconds),
        business_types: course.business_types,
        earned_scores: course.earned_scores,
        total_scores: course.total_scores,
        authors: authors
      },
      current_lesson: currentLesson || null
    });

  } catch (error) {
    console.error('Ошибка получения курса:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при получении курса'
    });
  }
}

const getAdditionalMaterials = async (req, res) => {
  const { courseId } = req.params;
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

    // Получаем дополнительные материалы
    const materialsQuery = `SELECT am.id, am.name, am.link, c.name as course_name, c.id_type_user as course_type
                          FROM additional_materials_courses am
                          LEFT JOIN courses c ON c.id = am.id_course
                          WHERE id_course = $1`;
    const materialsResult = await pool.query(materialsQuery, [courseId]);

    if (materialsResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Материалы не найдены'
      });
    }

    const courseType = materialsResult.rows[0].course_type;
        
    if (courseType && courseType !== 1 && courseType === userType) {
      hasAccess = true;
    }
    else if (courseType && courseType !== 1 && courseType !== userType){
      hasAccess = false;
    }

    // Если нет доступа, возвращаем ошибку
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: 'Доступ ограничен. Оформите подписку для просмотра дополнительных материалов.',
        need_subscription: true,
        has_access: false
      });
    }

    res.json({
      success: true,
      materials: materialsResult.rows,
      courseName: materialsResult.rows[0].course_name
    });

  } catch (error) {
    console.error('Ошибка получения материалов:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при получении материалов'
    });
  }
};

const assignCourseToUsers = async (req, res) => {
  const { 
    course_ids,
    user_ids_to_add = [], 
    user_ids_to_remove = [],
    is_multiple = false 
  } = req.body;

  try {
    // Проверяем существование курсов
    const courseQuery = 'SELECT id FROM courses WHERE id = ANY($1)';
    const courseResult = await pool.query(courseQuery, [course_ids]);

    if (courseResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Курсы не найдены'
      });
    }

    // Начинаем транзакцию
    await pool.query('BEGIN');

    if (is_multiple) {
      // Логика для назначения всех курсов
      for (const user_id of user_ids_to_add) {
        for (const course_id of course_ids) {
          // Проверяем, не назначен ли уже курс
          const checkQuery = 'SELECT id FROM users_courses WHERE id_user = $1 AND id_course = $2';
          const checkResult = await pool.query(checkQuery, [user_id, course_id]);

          if (checkResult.rows.length === 0) {
            // Добавляем запись
            const insertQuery = `
              INSERT INTO users_courses (id_user, id_course)
              VALUES ($1, $2)
            `;
            await pool.query(insertQuery, [user_id, course_id]);
          }
        }
      }
    } else {
      // Логика для одного курса (оригинальная)
      // Добавляем курс сотрудникам
      if (user_ids_to_add.length > 0) {
        for (const user_id of user_ids_to_add) {
          const checkQuery = 'SELECT id FROM users_courses WHERE id_user = $1 AND id_course = $2';
          const checkResult = await pool.query(checkQuery, [user_id, course_ids[0]]);

          if (checkResult.rows.length === 0) {
            const insertQuery = `
              INSERT INTO users_courses (id_user, id_course)
              VALUES ($1, $2)
            `;
            await pool.query(insertQuery, [user_id, course_ids[0]]);
          }
        }
      }

      // Удаляем курс у сотрудников
      if (user_ids_to_remove.length > 0) {
        for (const user_id of user_ids_to_remove) {
          const deleteQuery = 'DELETE FROM users_courses WHERE id_user = $1 AND id_course = $2';
          await pool.query(deleteQuery, [user_id, course_ids[0]]);
        }
      }
    }

    // Завершаем транзакцию
    await pool.query('COMMIT');

    let message = '';
    if (is_multiple) {
      message = `Все курсы (${course_ids.length}) назначены ${user_ids_to_add.length} сотрудникам`;
    } else {
      if (user_ids_to_add.length > 0 && user_ids_to_remove.length > 0) {
        message = `Курс назначен ${user_ids_to_add.length} сотрудникам и снят с ${user_ids_to_remove.length} сотрудников`;
      } else if (user_ids_to_add.length > 0) {
        message = `Курс назначен ${user_ids_to_add.length} сотрудникам`;
      } else if (user_ids_to_remove.length > 0) {
        message = `Курс снят с ${user_ids_to_remove.length} сотрудников`;
      } else {
        message = 'Нет изменений для сохранения';
      }
    }

    res.json({
      success: true,
      message: message
    });

  } catch (error) {
    // Откатываем транзакцию в случае ошибки
    await pool.query('ROLLBACK');
    console.error('Ошибка обновления назначения курсов:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при обновлении назначения курсов'
    });
  }
};

const getCourseWithProgress = async (req, res) => {
  const { courseId } = req.params;
  const userId = req.user.id;

  try {
    // Получаем данные курса
    const courseQuery = `
      SELECT 
        c.id,
        c.name,
        COUNT(DISTINCT CASE WHEN l.type = 1 THEN l.id END) as total_lessons,
        SUM(l.scores) as total_scores
      FROM courses c
      LEFT JOIN lessons l ON c.id = l.id_course
      WHERE c.id = $1
      GROUP BY c.id, c.name
    `;

    const courseResult = await pool.query(courseQuery, [courseId]);

    if (courseResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Курс не найден'
      });
    }

    const course = courseResult.rows[0];

    // Получаем прогресс пользователя по курсу
    const progressQuery = `
      SELECT 
        COUNT(DISTINCT CASE WHEN l.type = 1 THEN ul.id_lesson END) as completed_lessons,
        COALESCE(SUM(ul.score), 0) as earned_scores,
        MIN(ul.datetime) as start_date,
        MAX(ul.datetime) as last_activity
      FROM users_lessons ul
      LEFT JOIN lessons l ON ul.id_lesson = l.id
      WHERE ul.id_user = $1 AND l.id_course = $2 AND ul.datetime IS NOT NULL
    `;

    const progressResult = await pool.query(progressQuery, [userId, courseId]);

    res.json({
      success: true,
      course: course,
      progress: progressResult.rows[0] || {
        completed_lessons: 0,
        earned_scores: 0,
        start_date: null,
        last_activity: null
      }
    });

  } catch (error) {
    console.error('Ошибка получения курса с прогрессом:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при получении курса с прогрессом'
    });
  }
};

// Получение активности по курсу
const getCourseActivity = async (req, res) => {
  const { courseId } = req.params;
  const userId = req.user.id;

  try {
    const query = `
      SELECT 
        ul.datetime as datetime,
        l.name as lesson_name,
        l.type as lesson_type,
        ul.score,
        CASE 
          WHEN l.type = 3 THEN 'test_completed'
          ELSE 'lesson_completed'
        END as type,
        CASE 
          WHEN l.type = 3 THEN (
            SELECT COUNT(*) FROM questions q WHERE q.id_test = l.id
          )
          ELSE NULL
        END as total_questions
      FROM users_lessons ul
      LEFT JOIN lessons l ON ul.id_lesson = l.id
      WHERE ul.id_user = $1 AND l.id_course = $2 AND ul.datetime IS NOT NULL
      ORDER BY ul.datetime DESC
    `;

    const result = await pool.query(query, [userId, courseId]);

    res.json({
      success: true,
      activity: result.rows
    });

  } catch (error) {
    console.error('Ошибка получения активности курса:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при получении активности курса'
    });
  }
};

const getFile = async (req, res) => {
    const { fileId } = req.params;

    try {
        const query = `
        SELECT 
            am.id,
            am.name,
            am.link,
            am.id_course
        FROM additional_materials_courses am
        WHERE am.id = $1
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

// Получаем типы бизнеса
const getTypesBusiness = async (req, res) => {
  try {
    // Получаем все типы бизнеса
    const query = `
      SELECT id, name 
      FROM types_business 
      ORDER BY id
    `;

    const result = await pool.query(query);

    res.json({
      success: true,
      business: result.rows
    });

  } catch (error) {
    console.error('Ошибка получения типов бизнеса:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при получении типов бизнеса'
    });
  }
};

const getCoursesAndLessonsStats = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const query = `
      SELECT 
        COUNT(DISTINCT c.id) as total_courses,
        COUNT(l.id) as total_lessons
      FROM courses c
      LEFT JOIN lessons l ON l.id_course = c.id
      WHERE c.id_type_user = (SELECT u.id_type FROM users u WHERE u.id = $1)
        OR c.id_type_user = 1
    `;
      
    const result = await pool.query(query, [userId]);
    
    res.json({
      success: true,
      total_courses: parseInt(result.rows[0].total_courses),
      total_lessons: parseInt(result.rows[0].total_lessons)
    });
      
  } catch (error) {
    console.error('Ошибка получения статистики:', error);
    res.status(500).json({ success: false, message: 'Ошибка сервера' });
  }
};

module.exports = {
  getCourses,
  getCourseWithLessons,
  assignCourseToUsers,
  getCourseWithProgress,
  getCourseActivity,
  getAdditionalMaterials,
  getFile,
  getTypesBusiness,
  getCourseInfo,
  getCoursesAndLessonsStats
};