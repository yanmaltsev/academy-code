const pool = require('../config/database');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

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
        u.tg,
        u.nickname,
        u.id_company,
        TO_CHAR(birthday, 'YYYY-MM-DD') as birthday,
        u.date_unsubscription,
        c.name as company_name,
        ARRAY_AGG(
          JSON_BUILD_OBJECT(
            'id', p.id,
            'name', p.name,
            'ru_name', p.ru_name
          )
        ) as positions
      FROM users u
      LEFT JOIN company c ON u.id_company = c.id
      LEFT JOIN users_positions up ON u.id = up.id_user
      LEFT JOIN positions p ON up.id_position = p.id
      WHERE u.id = $1
      GROUP BY u.id, u.login, u.name, u.surname, u.id_company, u.date_unsubscription, c.name
    `;

    const result = await pool.query(query, [userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Пользователь не найден'
      });
    }

    const user = result.rows[0];

    // Форматируем дату подписки
    let unsubscriptionText = 'Не активна';
    if (user.date_unsubscription) {
      const unsubscriptionDate = new Date(user.date_unsubscription);
      unsubscriptionText = unsubscriptionDate.toLocaleDateString('ru-RU');
    }

    // Фильтруем null значения из массива должностей
    const userPositions = user.positions ? user.positions.filter(p => p.id !== null) : [];

    res.json({
      success: true,
      user: {
        id: user.id,
        login: user.login,
        name: user.name,
        surname: user.surname,
        tg: user.tg,
        nickname: user.nickname,
        birthday: user.birthday,
        company: {
          id: user.id_company,
          name: user.company_name
        },
        positions: userPositions,
        date_unsubscription: user.date_unsubscription,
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
  const { name, surname, tg, nickname, birthday, company_name } = req.body;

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
      const companyQuery = 'UPDATE company SET name = $1 WHERE id = $2';
      await pool.query(companyQuery, [company_name, id_company]);
    }

    const tgValue = tg && tg.trim() !== '' ? tg : null;
    const nicknameValue = nickname && nickname.trim() !== '' ? nickname : null;

    if (tgValue){
      const tgQuery = 'SELECT tg FROM users WHERE tg = $2 AND id != $1';
      const tgResult = await pool.query(tgQuery, [userId, tgValue.replace(/^@+/, '')]);

      if (tgResult.rows.length > 0) {
        await pool.query('ROLLBACK');
        return res.status(404).json({
          success: false,
          message: 'Данный Telegram уже используется'
        });
      }
    }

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
      SET name = $1, surname = $2, tg = $3, nickname = $4, birthday = $5
      WHERE id = $6
      RETURNING id, name, surname, tg, nickname, birthday, id_company
    `;

    const birthdayValue = birthday && birthday.trim() !== '' ? birthday : null;
    const userUpdateResult = await pool.query(userUpdateQuery, [name, surname, tgValue ? tgValue.replace(/^@+/, '') : tgValue, nicknameValue, birthdayValue, userId]);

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

const updateSubscriptionDate = async (req, res) => {
  const { login, date_subscription, date_unsubscription } = req.body;

  try {
    // Валидация входных данных
    if (!login || !date_subscription || !date_unsubscription) {
      return res.status(400).json({
        success: false,
        message: 'Логин и дата подписки обязательны'
      });
    }

    // Проверка формата даты
    const dateTimeRegex = /^\d{4}-\d{2}-\d{2}([T\s]\d{2}:\d{2}:\d{2})?$/;
    
    if (!dateTimeRegex.test(date_subscription) || !dateTimeRegex.test(date_unsubscription)) {
      return res.status(400).json({
        success: false,
        message: 'Неверный формат даты. Используйте формат YYYY-MM-DD или YYYY-MM-DD HH:MM:SS'
      });
    }

    // Проверяем существование пользователя
    const userCheck = await pool.query(
      'SELECT id FROM users WHERE login = $1',
      [login]
    );

    if (userCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Пользователь с таким логином не найден'
      });
    }

    const userId = userCheck.rows[0].id;

    // Обновляем дату подписки
    const updateQuery = `
      UPDATE users 
      SET date_subscription = $1, date_unsubscription = $2
      WHERE id = $3
      RETURNING id, login, date_subscription, date_unsubscription, id_company
    `;

    const result = await pool.query(updateQuery, [date_subscription, date_unsubscription, userId]);
    const updatedUser = result.rows[0];

    // Обновляем дату подписки у сотрудников компании
    const updateQueryEmployees = `
      UPDATE users 
      SET date_subscription = $1, date_unsubscription = $2
      WHERE id_company = $3
    `;

    const resultEmployees = await pool.query(updateQueryEmployees, [date_subscription, date_unsubscription, updatedUser.id_company]);

    res.json({
      success: true,
      message: 'Дата подписки успешно обновлена',
      user: {
        id: updatedUser.id,
        login: updatedUser.login,
        company_id: updatedUser.id_company,
        date_subscription: updatedUser.date_subscription,
        date_unsubscription: updatedUser.date_unsubscription
      }
    });

  } catch (error) {
    console.error('Ошибка обновления подписки:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при обновлении даты подписки'
    });
  }
};

// Проверка, есть ли чат с ботом
const checkTelegramChat = async (req, res) => {
  const userId = req.user.id;

  try {
    const userQuery = await pool.query(
      'SELECT u.tg, tc.chat_id FROM users u LEFT JOIN telegram_chats tc ON tc.tg = u.tg WHERE u.id = $1',
      [userId]
    );

    if (userQuery.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Пользователь не найден'
      });
    }

    const user = userQuery.rows[0];
    let hasActiveChat = false;
    let chatInfo = null;

    if (!user.chat_id) {
      return res.json({
        success: true,
        hasActiveChat: false,
        hasChatIdInDb: false,
        message: 'Необходимо начать диалог с ботом'
      });
    }

    const telegramBot = req.app.get('telegramBot');
    
    if (telegramBot) {
      try {
        // Пробуем получить информацию о чате
        chatInfo = await telegramBot.bot.getChat(user.chat_id);
        hasActiveChat = true;
        
        console.log(`✅ Чат активен для ${user.login}:`, {
          chatId: user.chat_id,
          type: chatInfo.type,
          title: chatInfo.title || 'Private chat'
        });
        
      } catch (tgError) {
        // Коды ошибок Telegram API
        if (tgError.response && tgError.response.body) {
          const errorCode = tgError.response.body.error_code;
          
          if (errorCode === 400) {
            // "Bad Request: chat not found" - чат не существует
            console.log(`❌ Чат не найден для ${user.login}`);
          } else if (errorCode === 403) {
            // "Forbidden: bot was blocked by the user" - бот заблокирован
            console.log(`❌ Бот заблокирован пользователем ${user.login}`);
          }
        } else {
          console.log(`❌ Ошибка проверки чата ${user.login}:`, tgError.message);
        }
        
        hasActiveChat = false;
      }
    }

    res.json({
      success: true,
      hasActiveChat: hasActiveChat,
      hasChatIdInDb: !!user.chat_id,
      chatId: user.chat_id,
      chatInfo: chatInfo,
      message: hasActiveChat 
        ? 'Telegram чат подключен и активен' 
        : 'Необходимо начать диалог с ботом',
      needsReconnect: !!user.chat_id && !hasActiveChat
    });

  } catch (error) {
    console.error('Ошибка проверки Telegram чата:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера'
    });
  }
};

// Запрос на смену пароля (шаг 1: создание кода)
const requestPasswordChange = async (req, res) => {
  const userId = req.user.id;
  const { newPassword } = req.body;

  try {
    // Валидация
    if (!newPassword) {
      return res.status(400).json({
          success: false,
          message: 'Необходимо заполнить поле с новым паролем'
      });
    }

    // Получаем данные пользователя
    const userQuery = await pool.query(
      'SELECT u.id, u.login, u.tg, tc.chat_id FROM users u JOIN users_positions up ON u.id = up.id_user JOIN telegram_chats tc ON tc.tg = u.tg WHERE u.id = $1 AND up.id_position = 1',
      [userId]
    );

    if (userQuery.rows.length === 0) {
      return res.status(404).json({
          success: false,
          message: 'Пользователь не найден'
      });
    }

    const user = userQuery.rows[0];

    // Проверяем, привязан ли Telegram
    if (!user.tg) {
      return res.status(400).json({
        success: false,
        message: 'Для смены пароля необходимо привязать Telegram'
      });
    }

    if (!user.chat_id) {      
      return res.json({
        success: false,
        message: 'Для смены пароля необходимо начать диалог с Telegram-ботом Академии Автократии',
      });
    }

    // Хешируем новый пароль заранее
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Генерируем 6-значный код подтверждения
    const verificationCode = Math.floor(100000 + Math.random() * 900000);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 минут

    // Удаляем старые запросы этого пользователя
    await pool.query(
        'DELETE FROM password_change_requests WHERE id_user = $1',
        [userId]
    );

    // Сохраняем запрос в базу
    await pool.query(
      `INSERT INTO password_change_requests 
        (id_user, new_password_hash, verification_code, expires_at) 
        VALUES ($1, $2, $3, $4)`,
      [userId, hashedPassword, verificationCode, expiresAt]
    );

    // Отправляем код в Telegram
    let telegramSent = false;
    try {
      const telegramBot = req.app.get('telegramBot');
      
      if (telegramBot) {
        telegramSent = await telegramBot.sendVerificationCode(
          user.tg,
          user.chat_id,
          verificationCode,
          user.login
        );
      }
    } catch (tgError) {
        console.error('Ошибка отправки кода в Telegram:', tgError.message);
    }

    if (!telegramSent) {
      // Если не удалось отправить, удаляем запрос
      await pool.query(
        'DELETE FROM password_change_requests WHERE id_user = $1',
        [userId]
      );
      
      return res.status(500).json({
        essage: 'Не удалось отправить код подтверждения. Проверьте привязку Telegram.'
      });
    }

    res.json({
      success: true,
      message: 'Код подтверждения отправлен в Telegram',
      codeExpiresIn: 10 // минут
    });

  } catch (error) {
    console.error('Ошибка запроса смены пароля:', error);
    res.status(500).json({
        success: false,
        message: 'Ошибка сервера'
    });
  }
};

// Подтверждение смены пароля (шаг 2: проверка кода)
const confirmPasswordChange = async (req, res) => {
    const userId = req.user.id;
    const { verificationCode } = req.body;

    try {
        // Проверяем код
        const requestQuery = await pool.query(
          `SELECT id, new_password_hash, expires_at 
            FROM password_change_requests 
            WHERE id_user = $1 AND verification_code = $2 AND used = false`,
          [userId, verificationCode]
        );

        if (requestQuery.rows.length === 0) {
          return res.status(400).json({
              success: false,
              message: 'Неверный код подтверждения'
          });
        }

        const request = requestQuery.rows[0];
        const now = new Date();

        // Проверяем срок действия кода
        if (now > request.expires_at) {
          // Удаляем просроченный запрос
          await pool.query(
            'DELETE FROM password_change_requests WHERE id = $1',
            [request.id]
          );
          
          return res.status(400).json({
            success: false,
            message: 'Срок действия кода истек'
          });
        }

        // Обновляем пароль пользователя
        await pool.query(
          'UPDATE users SET password = $1 WHERE id = $2',
          [request.new_password_hash, userId]
        );

        // Помечаем запрос как использованный
        await pool.query(
          'UPDATE password_change_requests SET used = true, confirmed_at = NOW() WHERE id = $1',
          [request.id]
        );

        // Получаем данные пользователя для уведомления
        const userQuery = await pool.query(
          'SELECT u.login, u.tg, tc.chat_id FROM users u JOIN telegram_chats tc ON tc.tg = u.tg WHERE u.id = $1',
          [userId]
        );

        const user = userQuery.rows[0];

        // Отправляем уведомление об успешной смене пароля
        let notificationSent = false;
        if (user.chat_id) {
          try {
            const telegramBot = req.app.get('telegramBot');
            if (telegramBot) {
              notificationSent = await telegramBot.sendPasswordChangedNotification(
                user.chat_id,
                user.login
              );
            }
          } catch (tgError) {
            console.error('Ошибка отправки уведомления:', tgError);
          }
        }

        res.json({
          success: true,
          message: 'Пароль успешно изменен' + (notificationSent ? '. Уведомление отправлено.' : ''),
          notificationSent: notificationSent
        });

    } catch (error) {
      console.error('Ошибка подтверждения смены пароля:', error);
      res.status(500).json({
        success: false,
        message: 'Ошибка сервера'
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
    return res.status(400).json({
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
      WHERE p.name != 'lpr' AND up.id_user = $1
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

    let positionQuery = `SELECT * FROM users_positions WHERE id_user=$1 AND id_position=1`;
    const lprResult = await pool.query(positionQuery, [userId]);

    let statsQuery;
    if (lprResult.rows.length !== 0){
      statsQuery = `
        SELECT 
        (
          SELECT COUNT(*) 
          FROM courses c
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

// Добавьте в module.exports
module.exports = {
  getUserProfile,
  updateUserProfile,
  getUserProgress,
  updateSubscriptionDate,
  checkTelegramChat,
  requestPasswordChange,
  confirmPasswordChange,
  getLastCourse,
  getPositions,
  getFavoriteCourses,
  addFavoriteCourse,
  removeFavoriteCourse,
  getUserAccess,
  getUserStats
};