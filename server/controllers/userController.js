const pool = require('../config/database');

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
        u.id_company,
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
  const { name, surname, company_name } = req.body;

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

    // Обновляем данные пользователя
    const userUpdateQuery = `
      UPDATE users 
      SET name = $1, surname = $2
      WHERE id = $3
      RETURNING id, name, surname, id_company
    `;

    const userUpdateResult = await pool.query(userUpdateQuery, [name, surname, userId]);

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
    const query = 'SELECT id_lesson, score FROM users_lessons WHERE id_user = $1';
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

module.exports = {
  getUserProfile,
  updateUserProfile,
  getUserProgress,
  updateSubscriptionDate
};