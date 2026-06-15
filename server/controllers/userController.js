const pool = require('../config/database');
const { s3, BUCKET, PUBLIC_URL } = require('../config/s3');
const { PutObjectCommand } = require('@aws-sdk/client-s3');
const sharp = require('sharp');

const getUserProfile = async (req, res) => {
  const userId = req.user.id;

  try {
    // Основная информация о пользователе и его должностях
    const query = `
      SELECT 
        u.id,
        u.login,
        u.name,
        u.surname,
        u.nickname,
        u.id_company,
        u.id_type,
        tu.link,
        u.email_confirmation,
        u.unlimited,
        u.onboarding,
        TO_CHAR(birthday, 'YYYY-MM-DD') as birthday,
        c.name as company_name,
        ARRAY_AGG(
          JSON_BUILD_OBJECT(
            'id', p.id,
            'name', p.name,
            'ru_name', p.ru_name
          )
        ) as positions
      FROM users u
      LEFT JOIN companies c ON u.id_company = c.id
      LEFT JOIN users_positions up ON u.id = up.id_user
      LEFT JOIN positions p ON up.id_position = p.id
      LEFT JOIN types_users tu ON u.id_type = tu.id
      WHERE u.id = $1
      GROUP BY u.id, u.login, u.name, u.surname, u.id_company, c.name, tu.link
    `;

    const result = await pool.query(query, [userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Пользователь не найден'
      });
    }

    const user = result.rows[0];

    // Фильтруем null значения из массива должностей
    const userPositions = user.positions ? user.positions.filter(p => p.id !== null) : [];
    
    // Проверяем, есть ли у пользователя должность с id = 1 или 6 (LPR)
    const hasLprPosition = userPositions.some(pos => pos.id === 1 || pos.id === 6);
    
    let platformId = user.id; // По умолчанию используем свой id
    
    // Если у пользователя нет должности LPR (id_position = 1)
    if (!hasLprPosition) {
      // Ищем в таблице users пользователя с такой же id_company, у которого есть должность LPR
      const lprUserQuery = `
        SELECT u.id
        FROM users u
        INNER JOIN users_positions up ON u.id = up.id_user
        WHERE u.id_company = $1 AND up.id_position = 1
        LIMIT 1
      `;
      
      const lprUserResult = await pool.query(lprUserQuery, [user.id_company]);
      
      if (lprUserResult.rows.length > 0) {
        platformId = lprUserResult.rows[0].id;
      }
    }

    let tg = null;
    let subscriptionStartDate = null;
    let subscriptionEndDate = null;
    
    if (platformId) {
      try {
        const apiKey = 'E6U0CWeYZwBt9c5Cgli3xD3OATfGFMh6y8ZpDByN';
        const response = await fetch(`https://api.club-avtokratiya.ru/w/users?platform_id=${platformId}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'api-key': apiKey
          }
        });

        if (response.ok) {
          const userData = await response.json();
          if (userData && userData.subscription_data && Object.keys(userData.subscription_data).length > 0) {
            const subscription = userData.subscription_data;
            
            // Форматируем даты в YYYY-MM-DD HH:mm:ss
            if (subscription.start_date) {
              const startDate = new Date(subscription.start_date);
              subscriptionStartDate = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, '0')}-${String(startDate.getDate()).padStart(2, '0')} ${String(startDate.getHours()).padStart(2, '0')}:${String(startDate.getMinutes()).padStart(2, '0')}:${String(startDate.getSeconds()).padStart(2, '0')}`;
            }
            if (subscription.end_date) {
              const endDate = new Date(subscription.end_date);
              subscriptionEndDate = `${endDate.getFullYear()}-${String(endDate.getMonth() + 1).padStart(2, '0')}-${String(endDate.getDate()).padStart(2, '0')} ${String(endDate.getHours()).padStart(2, '0')}:${String(endDate.getMinutes()).padStart(2, '0')}:${String(endDate.getSeconds()).padStart(2, '0')}`;
            }
          }
          if (userData && userData.tg_username) {
            tg = userData.tg_username;
          }
        }
      } catch (apiError) {
        console.error('Ошибка получения данных подписки из API:', apiError);
      }
    }

    let unsubscriptionText = null;
    if (subscriptionEndDate) {
      const unsubscriptionDate = new Date(subscriptionEndDate);
      unsubscriptionText = unsubscriptionDate.toLocaleDateString('ru-RU');
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        login: user.login,
        name: user.name,
        surname: user.surname,
        tg: tg,
        nickname: user.nickname,
        birthday: user.birthday,
        id_type: user.id_type,
        link_partner: user.link,
        unlimited: user.unlimited,
        onboarding: user.onboarding,
        email_confirmation: user.email_confirmation,
        company: {
          id: user.id_company,
          name: user.company_name
        },
        positions: userPositions,
        date_unsubscription: subscriptionEndDate,
        date_subscription: subscriptionStartDate,
        unsubscription_until: unsubscriptionText
      }
    });

  } catch (error) {
    console.error('Ошибка получения профиля:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при получении профиля'
    });
  }
};

const updateUserProfile = async (req, res) => {
  const userId = req.user.id;
  const { name, surname, nickname, birthday, company_name } = req.body;

  try {
    // Начинаем транзакцию
    await pool.query('BEGIN');

    // Получаем текущего пользователя чтобы узнать id_company
    const userQuery = 'SELECT id_company FROM users WHERE id = $1';
    const userResult = await pool.query(userQuery, [userId]);

    if (userResult.rows.length === 0) {
      await pool.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        message: 'Пользователь не найден'
      });
    }

    const id_company = userResult.rows[0].id_company;

    // Обновляем название компании
    if (id_company) {
      const companyQuery = 'UPDATE companies SET name = $1 WHERE id = $2';
      await pool.query(companyQuery, [company_name, id_company]);
    }

    const nicknameValue = nickname && nickname.trim() !== '' ? nickname : null;

    if (nicknameValue){
      const nicknameQuery = 'SELECT nickname FROM users WHERE nickname = $2 AND id != $1';
      const nicknameResult = await pool.query(nicknameQuery, [userId, nicknameValue]);

      if (nicknameResult.rows.length > 0) {
        await pool.query('ROLLBACK');
        return res.status(404).json({
          success: false,
          message: 'Данный никнейм уже используется'
        });
      }
    }

    // Обновляем данные пользователя
    const userUpdateQuery = `
      UPDATE users 
      SET name = $1, surname = $2, nickname = $3, birthday = $4
      WHERE id = $5
      RETURNING id, name, surname, nickname, TO_CHAR(birthday, 'YYYY-MM-DD') as birthday, id_company
    `;

    const birthdayValue = birthday && birthday.trim() !== '' ? birthday : null;
    const userUpdateResult = await pool.query(userUpdateQuery, [name, surname, nicknameValue, birthdayValue, userId]);

    // Завершаем транзакцию
    await pool.query('COMMIT');

    res.json({
      success: true,
      message: 'Профиль успешно обновлен',
      user: userUpdateResult.rows[0]
    });

  } catch (error) {
    // Откатываем транзакцию в случае ошибки
    await pool.query('ROLLBACK');
    
    console.error('Ошибка обновления профиля:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при обновлении профиля'
    });
  }
};

const updateUserOnboarding = async (req, res) => {
  const userId = req.user.id;
  const { name, surname, tg, birthday, company_name, business_type, team_size} = req.body;

  try {
    // Начинаем транзакцию
    await pool.query('BEGIN');

    // Получаем текущего пользователя чтобы узнать id_company
    const userQuery = 'SELECT id_company FROM users WHERE id = $1';
    const userResult = await pool.query(userQuery, [userId]);

    if (userResult.rows.length === 0) {
      await pool.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        message: 'Пользователь не найден'
      });
    }

    const id_company = userResult.rows[0].id_company;

    // Обновляем название компании
    if (id_company) {
      const companyQuery = 'UPDATE companies SET name = $1 WHERE id = $2';
      await pool.query(companyQuery, [company_name, id_company]);
    }

    // Обновляем данные пользователя
    const userUpdateQuery = `
      UPDATE users 
      SET name = $1, surname = $2, birthday = $3, onboarding = $4, onboarding_info = $5
      WHERE id = $6
      RETURNING id, name, surname, TO_CHAR(birthday, 'YYYY-MM-DD') as birthday, id_company
    `;

    const birthdayValue = birthday && birthday.trim() !== '' ? birthday : null;
    const onboarding_info = `Телеграм: ${tg}, Тип бизнеса: ${business_type}, Сотрудников в компании: ${team_size}`;
    const userUpdateResult = await pool.query(userUpdateQuery, [name, surname, birthdayValue, true, onboarding_info, userId]);

    // Завершаем транзакцию
    await pool.query('COMMIT');

    res.json({
      success: true,
      message: 'Профиль успешно обновлен',
      user: userUpdateResult.rows[0]
    });

  } catch (error) {
    // Откатываем транзакцию в случае ошибки
    await pool.query('ROLLBACK');
    
    console.error('Ошибка обновления профиля:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при обновлении профиля'
    });
  }
};

const getUserProgress = async (req, res) => {
  const userId = req.user.id;

  try {
    const query = 'SELECT id_lesson, score FROM users_lessons WHERE id_user = $1 AND datetime IS NOT NULL';
    const result = await pool.query(query, [userId]);

    res.json({
      success: true,
      progress: result.rows
    });

  } catch (error) {
    console.error('Ошибка получения прогресса:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при получении прогресса'
    });
  }
};

const getLastCourse = async (req, res) => {
  const userId = req.user.id;
  const requestQuery = await pool.query(
    `SELECT id_course FROM public.users_lessons ul
      LEFT JOIN lessons l ON l.id = ul.id_lesson
      WHERE id_user = $1 AND l.id_category = 1
    ORDER BY datetime DESC
    LIMIT 1`,
    [userId]
  );

  if (requestQuery.rows.length === 0) {
    return res.json({
      success: false,
      message: 'Курс не найден или обучение не начато'
    });
  }

  const courseId = requestQuery.rows[0].id_course;

  const courseQuery = await pool.query(
    `SELECT 
      c.id,
      c.name,
      c.description,
      COUNT(CASE WHEN l.type = 1 THEN 1 END) as lessons_count,
      COALESCE(SUM(EXTRACT(EPOCH FROM l.duration)), 0) as total_seconds,
      COALESCE(SUM(l.scores), 0) as total_scores,
      COALESCE(SUM(ul.score), 0) as earned_scores
    FROM courses c
    LEFT JOIN lessons l ON c.id = l.id_course
    LEFT JOIN users_lessons ul ON l.id = ul.id_lesson AND ul.id_user = $2
    WHERE c.id = $1
    GROUP BY c.id`,
    [courseId, userId]
  );

  if (courseQuery.rows.length === 0) {
    return res.json({
      success: false,
      message: 'Курс не найден или обучение не начато'
    });
  }

  const course = courseQuery.rows[0];
    
  const roundToHalfHour = (seconds) => {
    const hours = seconds / 3600;
    return Math.round(hours * 2) / 2;
  };

  res.json({
    success: true,
    course: {
      id: course.id,
      name: course.name,
      description: course.description,
      image: course.image,
      lessons_count: parseInt(course.lessons_count) || 0,
      duration: roundToHalfHour(course.total_seconds),
      total_scores: parseInt(course.total_scores) || 0,
      earned_scores: parseInt(course.earned_scores) || 0
    }
  });
}

// Получаем должности
const getPositions = async (req, res) => {
  const userId = req.user.id;
  try {
    // Получаем все должности пользователя кроме LPR
    const query = `
      SELECT p.id, p.ru_name 
      FROM positions p
      JOIN users_positions up ON up.id_position = p.id
      WHERE p.name NOT IN ('lpr', 'expert') AND up.id_user = $1
      ORDER BY id
    `;

    const result = await pool.query(query, [userId]);

    res.json({
      success: true,
      positions: result.rows
    });

  } catch (error) {
    console.error('Ошибка получения должностей:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при получении должностей'
    });
  }
};

const getFavoriteCourses = async (req, res) => {
  const userId = req.user.id;

  try {
    const query = `
      SELECT ufc.id_course 
      FROM users_favorite_courses ufc
      WHERE ufc.id_user = $1
    `;

    const result = await pool.query(query, [userId]);

    const favoriteCourses = result.rows.map(row => row.id_course);

    res.json({
      success: true,
      favoriteCourses: favoriteCourses
    });

  } catch (error) {
    console.error('Ошибка получения избранных курсов:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при получении избранных курсов'
    });
  }
};

const addFavoriteCourse = async (req, res) => {
  const userId = req.user.id;
  const { courseId } = req.params;

  try {
    const courseCheck = await pool.query(
      'SELECT id FROM courses WHERE id = $1',
      [courseId]
    );

    if (courseCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Курс не найден'
      });
    }

    const checkQuery = `
      SELECT id FROM users_favorite_courses 
      WHERE id_user = $1 AND id_course = $2
    `;

    const checkResult = await pool.query(checkQuery, [userId, courseId]);

    if (checkResult.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Курс уже в избранном'
      });
    }

    const insertQuery = `
      INSERT INTO users_favorite_courses (id_user, id_course)
      VALUES ($1, $2)
      RETURNING id
    `;

    await pool.query(insertQuery, [userId, courseId]);

    res.json({
      success: true,
      message: 'Курс добавлен в избранное'
    });

  } catch (error) {
    console.error('Ошибка добавления курса в избранное:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при добавлении курса в избранное'
    });
  }
};

const removeFavoriteCourse = async (req, res) => {
  const userId = req.user.id;
  const { courseId } = req.params;

  try {
    const deleteQuery = `
      DELETE FROM users_favorite_courses 
      WHERE id_user = $1 AND id_course = $2
      RETURNING id
    `;

    const result = await pool.query(deleteQuery, [userId, courseId]);

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Курс не найден в избранном'
      });
    }

    res.json({
      success: true,
      message: 'Курс удален из избранного'
    });

  } catch (error) {
    console.error('Ошибка удаления курса из избранного:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при удалении курса из избранного'
    });
  }
};

const getFavoriteMaterials = async (req, res) => {
  const userId = req.user.id;

  try {
    const query = `
      SELECT ufm.id_material 
      FROM users_favorite_materials ufm
      WHERE ufm.id_user = $1
    `;

    const result = await pool.query(query, [userId]);
    const favoriteMaterials = result.rows.map(row => row.id_material);

    res.json({
      success: true,
      favoriteMaterials: favoriteMaterials
    });

  } catch (error) {
    console.error('Ошибка получения избранных материалов:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при получении избранных материалов'
    });
  }
};

// Добавить материал в избранное
const addFavoriteMaterial = async (req, res) => {
  const userId = req.user.id;
  const { materialId } = req.params;

  try {
    const materialCheck = await pool.query(
      'SELECT id FROM avtokratiya_materials WHERE id = $1',
      [materialId]
    );

    if (materialCheck.rows.length === 0) {
      return res.status(404).json({
          success: false,
          message: 'Материал не найден'
      });
    }

    const checkQuery = `
      SELECT id FROM users_favorite_materials 
      WHERE id_user = $1 AND id_material = $2
    `;

    const checkResult = await pool.query(checkQuery, [userId, materialId]);

    if (checkResult.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Материал уже в избранном'
      });
    }

    const insertQuery = `
      INSERT INTO users_favorite_materials (id_user, id_material)
      VALUES ($1, $2)
      RETURNING id
    `;

    await pool.query(insertQuery, [userId, materialId]);

    res.json({
      success: true,
      message: 'Материал добавлен в избранное'
    });

  } catch (error) {
    console.error('Ошибка добавления материала в избранное:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при добавлении материала в избранное'
    });
  }
};

// Удалить материал из избранного
const removeFavoriteMaterial = async (req, res) => {
  const userId = req.user.id;
  const { materialId } = req.params;

  try {
    const deleteQuery = `
      DELETE FROM users_favorite_materials 
      WHERE id_user = $1 AND id_material = $2
      RETURNING id
    `;

    const result = await pool.query(deleteQuery, [userId, materialId]);

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Материал не найден в избранном'
      });
    }

    res.json({
      success: true,
      message: 'Материал удален из избранного'
    });

  } catch (error) {
    console.error('Ошибка удаления материала из избранного:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при удалении материала из избранного'
    });
  }
};

const getFavoriteLessons = async (req, res) => {
  const userId = req.user.id;

  try {
    const query = `
      SELECT ufl.id_lesson 
      FROM users_favorite_lessons ufl
      WHERE ufl.id_user = $1
    `;

    const result = await pool.query(query, [userId]);
    const favoriteLessons = result.rows.map(row => row.id_lesson);

    res.json({
      success: true,
      favoriteLessons: favoriteLessons
    });

  } catch (error) {
    console.error('Ошибка получения избранных уроков:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при получении избранных уроков'
    });
  }
};

// Добавить урок в избранное
const addFavoriteLesson = async (req, res) => {
  const userId = req.user.id;
  const { lessonId } = req.params;

  try {
    const lessonCheck = await pool.query(
      'SELECT id FROM lessons WHERE id = $1',
      [lessonId]
    );

    if (lessonCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Урок не найден'
      });
    }

    const checkQuery = `
      SELECT id FROM users_favorite_lessons 
      WHERE id_user = $1 AND id_lesson = $2
    `;

    const checkResult = await pool.query(checkQuery, [userId, lessonId]);

    if (checkResult.rows.length > 0) {
      return res.status(400).json({
          success: false,
          message: 'Урок уже в избранном'
      });
    }

    const insertQuery = `
      INSERT INTO users_favorite_lessons (id_user, id_lesson)
      VALUES ($1, $2)
      RETURNING id
    `;

    await pool.query(insertQuery, [userId, lessonId]);

    res.json({
      success: true,
      message: 'Урок добавлен в избранное'
    });

  } catch (error) {
    console.error('Ошибка добавления урока в избранное:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при добавлении урока в избранное'
    });
  }
};

// Удалить урок из избранного
const removeFavoriteLesson = async (req, res) => {
  const userId = req.user.id;
  const { lessonId } = req.params;

  try {
    const deleteQuery = `
      DELETE FROM users_favorite_lessons 
      WHERE id_user = $1 AND id_lesson = $2
      RETURNING id
    `;

    const result = await pool.query(deleteQuery, [userId, lessonId]);

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Урок не найден в избранном'
      });
    }

    res.json({
      success: true,
      message: 'Урок удален из избранного'
    });

  } catch (error) {
    console.error('Ошибка удаления урока из избранного:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при удалении урока из избранного'
    });
  }
};

const getUserAccess = async (req, res) => {
  const userId = req.user.id;

  try {
    const accessQuery = `
      SELECT id, id_page, id_access
      FROM access
      WHERE id_user = $1
    `;
    
    const accessResult = await pool.query(accessQuery, [userId]);

    res.json({
      success: true,
      access: accessResult.rows
    });

  } catch (error) {
    console.error('Ошибка получения прав доступа:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при получении прав доступа'
    });
  }
};

const getUserStats = async (req, res) => {
  try {
    const userId = req.user.id;

    let positionQuery = `SELECT * FROM users_positions WHERE id_user=$1 AND id_position IN (1, 6)`;
    const lprResult = await pool.query(positionQuery, [userId]);

    let statsQuery;
    if (lprResult.rows.length !== 0){
      statsQuery = `
        SELECT 
        (
          SELECT COUNT(*) 
          FROM courses c WHERE c.id_type_user = u.id_type OR c.id_type_user = 1
        ) as user_courses_count,
        (
          SELECT COUNT(DISTINCT c.id)
          FROM courses c
          WHERE (
            SELECT COUNT(*) 
            FROM lessons l 
            WHERE l.id_course = c.id
          ) = (
            SELECT COUNT(*) 
            FROM users_lessons ul
            WHERE ul.id_user = u.id
              AND ul.datetime IS NOT NULL 
              AND ul.id_lesson IN (
                SELECT id 
                FROM lessons 
                WHERE id_course = c.id
              )
          )
        ) as completed_courses_count
      FROM users u
      WHERE u.id = $1
      `;
    } else{
      statsQuery = `
        SELECT 
          (
            SELECT COUNT(*) 
            FROM users_courses uc_count 
            WHERE uc_count.id_user = u.id
          ) as user_courses_count,
          (
            SELECT COUNT(*)
            FROM users_courses uc_completed
            WHERE uc_completed.id_user = u.id
              AND (
                SELECT COUNT(*) 
                FROM lessons l 
                WHERE l.id_course = uc_completed.id_course
              ) = (
                SELECT COUNT(*) 
                FROM users_lessons ul
                WHERE ul.id_user = u.id 
                  AND ul.datetime IS NOT NULL
                  AND ul.id_lesson IN (
                    SELECT id 
                    FROM lessons 
                    WHERE id_course = uc_completed.id_course
                  )
              )
          ) as completed_courses_count
      FROM users u
      WHERE u.id = $1
      `;
    }

    const statsResult = await pool.query(statsQuery, [userId]);

    res.json({
      success: true,
      stats: statsResult.rows[0]
    });

  } catch (error) {
    console.error('Ошибка получения статистики:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при получении статистики'
    });
  }
};

const uploadAvatar = async (req, res) => {
  const userId = req.user.id;
  
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'Файл не выбран'
    });
  }

  if (!req.file.mimetype.startsWith('image/')) {
    return res.status(400).json({
      success: false,
      message: 'Можно загружать только изображения'
    });
  }

  if (req.file.size > 5 * 1024 * 1024) {
    return res.status(400).json({
      success: false,
      message: 'Размер файла не должен превышать 5 МБ'
    });
  }

  try {
    // Обрезаем и ресайзим изображение до квадрата 200x200
    const processedImage = await sharp(req.file.buffer)
      .resize(200, 200, {
        fit: 'cover',      // Обрезает до квадрата, сохраняя пропорции
        position: 'center' // Центрирует изображение
      })
      .png()                 // Конвертируем в PNG
      .toBuffer();

    const s3Key = `users/${userId}.png`;
      
    const command = new PutObjectCommand({
      Bucket: BUCKET,
      Key: s3Key,
      Body: processedImage,
      ContentType: 'image/png',
      ACL: 'public-read'
    });
      
    await s3.send(command);

    res.json({
      success: true,
      message: 'Аватар успешно обновлен',
      avatarUrl: `${PUBLIC_URL}/${s3Key}`
    });

  } catch (error) {
    console.error('Ошибка загрузки аватара:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при загрузке аватара'
    });
  }
};

// Добавьте в module.exports
module.exports = {
  getUserProfile,
  updateUserProfile,
  updateUserOnboarding,
  getUserProgress,
  getLastCourse,
  getPositions,
  getFavoriteCourses,
  addFavoriteCourse,
  removeFavoriteCourse,
  getFavoriteMaterials,
  addFavoriteMaterial,
  getFavoriteLessons,
  addFavoriteLesson,
  removeFavoriteLesson,
  removeFavoriteMaterial,
  getUserAccess,
  getUserStats,
  uploadAvatar
};