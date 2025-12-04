const pool = require('../config/database');

const getUserProfile = async (req, res) => {
  const userId = req.user.id;

  try {
    const query = `
      SELECT 
        u.id,
        u.login,
        u.name,
        u.surname,
        u.id_company,
        u.id_type,
        u.date_subscription,
        c.name as company_name,
        tu.ru_name as position_name
      FROM users u
      LEFT JOIN company c ON u.id_company = c.id
      LEFT JOIN types_users tu ON u.id_type = tu.id
      WHERE u.id = $1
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
    let subscriptionText = 'Не активна';
    if (user.date_subscription) {
      const subscriptionDate = new Date(user.date_subscription);
      subscriptionDate.setMonth(subscriptionDate.getMonth() + 1); // Добавляем месяц
      subscriptionText = subscriptionDate.toLocaleDateString('ru-RU');
    }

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
        position: user.position_name,
        type: user.id_type,
        date_subscription: user.date_subscription,
        subscription_until: subscriptionText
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

module.exports = {
  getUserProfile,
  updateUserProfile,
  getUserProgress
};