const pool = require('../config/database');
const bcrypt = require('bcryptjs');

const getEmployees = async (req, res) => {
  try {
    const userId = req.user.id;
    const { position_id, course_id } = req.query;

    // Сначала получаем компанию пользователя
    const companyQuery = 'SELECT id_company FROM users WHERE id = $1';
    const companyResult = await pool.query(companyQuery, [userId]);

    if (companyResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Пользователь не найден'
      });
    }

    const companyId = companyResult.rows[0].id_company;

    // Всегда загружаем информацию о назначении, если передан course_id
    let employeesQuery = `
      SELECT 
        u.id,
        u.login,
        u.name,
        u.surname,
        u.id_type,
        tu.ru_name as position,
        CASE WHEN uc.id IS NOT NULL THEN true ELSE false END as is_assigned
      FROM users u
      LEFT JOIN types_users tu ON u.id_type = tu.id
      LEFT JOIN users_courses uc ON u.id = uc.id_user AND uc.id_course = $3
      WHERE u.id_company = $1 AND u.id != $2
    `;

    const queryParams = [companyId, userId];

    // Если передан course_id, добавляем его в параметры
    if (course_id) {
      queryParams.push(course_id);
    } else {
      // Если course_id не передан, используем NULL для проверки назначения
      queryParams.push(null);
    }

    // Добавляем фильтр по должности если указан
    if (position_id) {
      employeesQuery += ' AND u.id_type = $4';
      queryParams.push(position_id);
    }

    employeesQuery += ' ORDER BY u.name, u.surname';

    const employeesResult = await pool.query(employeesQuery, queryParams);

    res.json({
      success: true,
      employees: employeesResult.rows
    });

  } catch (error) {
    console.error('Ошибка получения сотрудников:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при получении сотрудников'
    });
  }
};

const getPositions = async (req, res) => {
  try {
    // Получаем все должности кроме LPR
    const query = `
      SELECT id, ru_name 
      FROM types_users 
      WHERE name != 'lpr'
      ORDER BY id
    `;

    const result = await pool.query(query);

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

const addEmployee = async (req, res) => {
  const { name, surname, login, password, id_type } = req.body;

  try {
    // Проверяем обязательные поля
    if (!name || !surname || !login || !password || !id_type) {
      return res.status(400).json({
        success: false,
        message: 'Все поля обязательны для заполнения'
      });
    }

    // Проверяем, не занят ли логин
    const checkLoginQuery = 'SELECT id FROM users WHERE login = $1';
    const checkLoginResult = await pool.query(checkLoginQuery, [login]);

    if (checkLoginResult.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Логин уже занят'
      });
    }

    // Получаем данные текущего пользователя (LPR)
    const currentUserQuery = 'SELECT id_company, date_subscription FROM users WHERE id = $1';
    const currentUserResult = await pool.query(currentUserQuery, [req.user.id]);

    if (currentUserResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Пользователь не найден'
      });
    }

    const { id_company, date_subscription } = currentUserResult.rows[0];

    // Проверяем количество сотрудников в компании
    const countEmployeesQuery = `
      SELECT COUNT(*) as employee_count 
      FROM users 
      WHERE id_company = $1 
      AND id != $2
    `;
    const countResult = await pool.query(countEmployeesQuery, [id_company, req.user.id]);
    const employeeCount = parseInt(countResult.rows[0].employee_count);

    if (employeeCount >= 10) {
      return res.status(400).json({
        success: false,
        message: 'Превышено максимальное количество сотрудников'
      });
    }

    // Хешируем пароль
    const hashedPassword = await bcrypt.hash(password, 10);

    // Добавляем сотрудника
    const insertQuery = `
      INSERT INTO users (login, password, id_type, name, surname, id_company, date_subscription)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id, login, name, surname, id_type
    `;

    const insertResult = await pool.query(insertQuery, [
      login,
      hashedPassword,
      id_type,
      name,
      surname,
      id_company,
      date_subscription
    ]);

    res.json({
      success: true,
      message: 'Сотрудник успешно добавлен',
      employee: insertResult.rows[0]
    });

  } catch (error) {
    console.error('Ошибка добавления сотрудника:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при добавлении сотрудника'
    });
  }
};

const getEmployeeProgress = async (req, res) => {
  const { employeeId } = req.params;

  try {
    // Получаем все уроки, пройденные сотрудником
    const query = `
      SELECT 
  SUM(total_scores) as grand_total_scores,
  SUM(earned_scores) as grand_total_earned_scores
FROM (
  SELECT 
    c.id as course_id,
    c.name as course_name,
    COALESCE(SUM(l.scores), 0) as total_scores,
    COALESCE(SUM(CASE WHEN ul.score IS NOT NULL THEN ul.score ELSE 0 END), 0) as earned_scores
  FROM courses c
  LEFT JOIN lessons l ON c.id = l.id_course
  LEFT JOIN users_lessons ul ON l.id = ul.id_lesson AND ul.id_user = $1
  WHERE EXISTS(
    SELECT 1 FROM users_courses uc 
    WHERE uc.id_user = $1 AND uc.id_course = c.id
  )
  GROUP BY c.id, c.name
) as course_summaries;
    `;
    
    const result = await pool.query(query, [employeeId]);

    res.json({
      success: true,
      progress: result.rows
    });

  } catch (error) {
    console.error('Ошибка получения прогресса сотрудника:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при получении прогресса сотрудника'
    });
  }
};

const getEmployeeCoursesWithProgress = async (req, res) => {
  const { employeeId } = req.params;

  try {
    const query = `
      SELECT 
        c.id,
        c.name,
        COUNT(DISTINCT l.id) as total_lessons,
        COUNT(DISTINCT ul.id_lesson) as completed_lessons,
        COALESCE(SUM(l.scores), 0) as total_scores,
        COALESCE(SUM(ul.score), 0) as earned_scores,
        CASE 
          WHEN COALESCE(SUM(l.scores), 0) > 0 
          THEN ROUND((COALESCE(SUM(ul.score), 0) * 100.0 / SUM(l.scores)))
          ELSE 0 
        END as percentage,
        MIN(ul.datetime) as start_date,
        MAX(ul.datetime) as last_activity
        FROM users_courses uc
        LEFT JOIN courses c ON uc.id_course = c.id
        LEFT JOIN lessons l ON c.id = l.id_course
        LEFT JOIN users_lessons ul ON l.id = ul.id_lesson AND ul.id_user = $1
        WHERE uc.id_user = $1
        GROUP BY c.id, c.name
        ORDER BY c.name
    `;

    const result = await pool.query(query, [employeeId]);

    res.json({
      success: true,
      courses: result.rows
    });

  } catch (error) {
    console.error('Ошибка получения курсов с прогрессом:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при получении курсов с прогрессом'
    });
  }
};

// Получение активности сотрудника
const getEmployeeActivity = async (req, res) => {
  const { employeeId } = req.params;

  try {
    const query = `
      SELECT 
        ul.datetime,
        l.name as lesson_name,
        l.type as lesson_type,
        c.name as course_name,
        ul.score,
        l.scores as max_score,
        CASE 
          WHEN l.type = 3 THEN 'test_completed'
          ELSE 'lesson_completed'
        END as type,
        -- Для тестов получаем количество вопросов
        CASE 
          WHEN l.type = 3 THEN (
            SELECT COUNT(*) FROM questions q WHERE q.id_test = l.id
          )
          ELSE NULL
        END as total_questions
      FROM users_lessons ul
      LEFT JOIN lessons l ON ul.id_lesson = l.id
      LEFT JOIN courses c ON l.id_course = c.id
      WHERE ul.id_user = $1
      ORDER BY ul.datetime DESC
      LIMIT 50
    `;

    const result = await pool.query(query, [employeeId]);

    res.json({
      success: true,
      activity: result.rows
    });

  } catch (error) {
    console.error('Ошибка получения активности:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при получении активности'
    });
  }
};

// Сброс прогресса сотрудника
const resetEmployeeProgress = async (req, res) => {
  const { employeeId } = req.params;
  const userId = req.user.id;

  try {
    // Проверяем права (только LPR может сбрасывать прогресс)
    const userQuery = 'SELECT id_type FROM users WHERE id = $1';
    const userResult = await pool.query(userQuery, [userId]);

    if (userResult.rows.length === 0 || userResult.rows[0].id_type !== 1) {
      return res.status(403).json({
        success: false,
        message: 'Доступ запрещен. Только LPR может сбрасывать прогресс'
      });
    }

    // Начинаем транзакцию
    await pool.query('BEGIN');

    // Удаляем весь прогресс сотрудника
    const deleteProgressQuery = 'DELETE FROM users_lessons WHERE id_user = $1';
    await pool.query(deleteProgressQuery, [employeeId]);

    // Завершаем транзакцию
    await pool.query('COMMIT');

    res.json({
      success: true,
      message: 'Прогресс сотрудника успешно сброшен'
    });

  } catch (error) {
    // Откатываем транзакцию в случае ошибки
    await pool.query('ROLLBACK');
    console.error('Ошибка сброса прогресса:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при сбросе прогресса'
    });
  }
};

const getEmployee = async (req, res) => {
  const { employeeId } = req.params;
  const userId = req.user.id;

  try {
    // Проверяем права доступа (сотрудник должен быть в той же компании)
    const checkAccessQuery = `
      SELECT u1.id_company 
      FROM users u1
      WHERE u1.id = $1
    `;
    const checkAccessResult = await pool.query(checkAccessQuery, [userId]);

    if (checkAccessResult.rows.length === 0) {
      return res.status(403).json({
        success: false,
        message: 'Доступ запрещен'
      });
    }

    const companyId = checkAccessResult.rows[0].id_company;

    const employeeQuery = `
      SELECT 
        u.id,
        u.login,
        u.name,
        u.surname,
        u.id_type,
        tu.ru_name as position
      FROM users u
      LEFT JOIN types_users tu ON u.id_type = tu.id
      WHERE u.id = $1 AND u.id_company = $2
    `;

    const result = await pool.query(employeeQuery, [employeeId, companyId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Сотрудник не найден или доступ запрещен'
      });
    }

    res.json({
      success: true,
      employee: result.rows[0]
    });

  } catch (error) {
    console.error('Ошибка получения данных сотрудника:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при получении данных сотрудника'
    });
  }
};

module.exports = {
  getEmployees,
  getPositions,
  addEmployee,
  getEmployeeProgress,
  getEmployeeCoursesWithProgress,
  getEmployeeActivity,
  resetEmployeeProgress,
  getEmployee
};