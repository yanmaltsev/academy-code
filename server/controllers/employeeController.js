const pool = require('../config/database');
const bcrypt = require('bcryptjs');

const getEmployees = async (req, res) => {
  try {
    const userId = req.user.id;
    const { course_id } = req.query;

    const positionsQuery = 'SELECT id_position FROM courses_positions WHERE id_course = $1';
    const positionsResult = await pool.query(positionsQuery, [course_id]);
    const positions = positionsResult.rows.map(item => item.id_position);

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

    let employeesQuery = `
      SELECT 
        u.id,
        u.login,
        u.name,
        u.surname,
        u.nickname,
        ARRAY_AGG(
            JSON_BUILD_OBJECT(
                'id', p.id,
                'name', p.name,
                'ru_name', p.ru_name
            )
        ) as positions,
        CASE WHEN uc.id IS NOT NULL THEN true ELSE false END as is_assigned,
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
    LEFT JOIN users_positions up ON u.id = up.id_user
    LEFT JOIN positions p ON up.id_position = p.id
    LEFT JOIN users_courses uc ON u.id = uc.id_user AND uc.id_course = $3
    WHERE u.id_company = $1 
        AND u.id != $2 
        AND p.id != 1
    `;

    const queryParams = [companyId, userId];

    // Если передан course_id, добавляем его в параметры
    if (course_id) {
      queryParams.push(course_id);
    } else {
      // Если course_id не передан, используем NULL для проверки назначения
      queryParams.push(null);
    }

    // Добавляем фильтр по массиву должностей если указаны
    if (positions && positions.length > 0) {
      const positionIds = Array.isArray(positions) ? positions : [positions];
      
      // Используем ANY для проверки вхождения в массив
      employeesQuery += ` AND EXISTS(
        SELECT 1 FROM users_positions up2 
        WHERE up2.id_user = u.id AND up2.id_position = ANY($${queryParams.length + 1})
      )`;
      queryParams.push(positionIds);
    }

    // Единое GROUP BY в конце
    employeesQuery += ` GROUP BY u.id, u.login, u.name, u.surname, u.nickname, uc.id
                       ORDER BY u.surname, u.name`;

    const employeesResult = await pool.query(employeesQuery, queryParams);

    // Очищаем null значения из массивов positions
    const employees = employeesResult.rows.map(employee => ({
      ...employee,
      positions: employee.positions.filter(p => p.id !== null),
    }));

    res.json({
      success: true,
      employees: employees
    });

  } catch (error) {
    console.error('Ошибка получения сотрудников:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при получении сотрудников'
    });
  }
};

// Получаем должности
const getPositions = async (req, res) => {
  try {
    // Получаем все должности кроме LPR
    const query = `
      SELECT id, name, ru_name 
      FROM positions 
      WHERE name NOT IN ('lpr', 'expert')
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
  const { name, surname, login, password, positions, pageAccess } = req.body;

  try {
    // Проверяем обязательные поля
    if (!name || !surname || !login || !password || !positions || !Array.isArray(positions) || positions.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Все поля обязательны для заполнения'
      });
    }

    const normalizedLogin = login.toLowerCase();

    // Проверяем, не занят ли логин
    const checkLoginQuery = 'SELECT id FROM users WHERE LOWER(login) = $1';
    const checkLoginResult = await pool.query(checkLoginQuery, [normalizedLogin]);

    if (checkLoginResult.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Логин уже занят'
      });
    }

    // Получаем данные текущего пользователя
    const currentUserQuery = 'SELECT id_company, id_type, unlimited FROM users WHERE id = $1';
    const currentUserResult = await pool.query(currentUserQuery, [req.user.id]);

    if (currentUserResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Пользователь не найден'
      });
    }

    const { id_company, id_type, unlimited } = currentUserResult.rows[0];

    // Получаем лимит сотрудников из таблицы companies
    const companyQuery = `
      SELECT number_employees 
      FROM companies 
      WHERE id = $1
    `;
    const companyResult = await pool.query(companyQuery, [id_company]);
    
    if (companyResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Компания не найдена'
      });
    }

    const maxEmployees = parseInt(companyResult.rows[0].number_employees);

    // Проверяем количество сотрудников в компании
    const countEmployeesQuery = `
      SELECT COUNT(DISTINCT up.id_user) as employee_count 
      FROM users u
      LEFT JOIN users_positions up ON u.id = up.id_user
      WHERE u.id_company = $1 
    `;
    const countResult = await pool.query(countEmployeesQuery, [id_company]);
    const employeeCount = parseInt(countResult.rows[0].employee_count);

    if (employeeCount >= maxEmployees) {
      return res.status(400).json({
        success: false,
        message: 'Превышено максимальное количество сотрудников'
      });
    }

    // Начинаем транзакцию
    await pool.query('BEGIN');

    // Хешируем пароль
    const hashedPassword = await bcrypt.hash(password, 10);

    // Добавляем сотрудника
    const insertQuery = `
      INSERT INTO users (login, password, name, surname, id_company, id_type, email_confirmation, unlimited)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, login, name, surname
    `;

    const insertResult = await pool.query(insertQuery, [
      login,
      hashedPassword,
      name,
      surname,
      id_company,
      id_type,
      true,
      unlimited
    ]);

    const newUserId = insertResult.rows[0].id;

    // Добавляем связи с должностями
    for (const positionId of positions) {
      await pool.query(
        'INSERT INTO users_positions (id_user, id_position) VALUES ($1, $2)',
        [newUserId, positionId]
      );
    }

    // Добавляем права доступа из pageAccess
    if (pageAccess && Object.keys(pageAccess).length > 0) {
      for (const [pageId, accessId] of Object.entries(pageAccess)) {
        await pool.query(
          'INSERT INTO access (id_user, id_page, id_access) VALUES ($1, $2, $3)',
          [newUserId, pageId, accessId]
        );
      }
    }

    // Завершаем транзакцию
    await pool.query('COMMIT');

    // Получаем полные данные сотрудника с должностями
    const employeeQuery = `
      SELECT 
        u.id,
        u.login,
        u.name,
        u.surname,
        ARRAY_AGG(
          JSON_BUILD_OBJECT(
            'id', p.id,
            'ru_name', p.ru_name
          )
        ) as positions
      FROM users u
      LEFT JOIN users_positions up ON u.id = up.id_user
      LEFT JOIN positions p ON up.id_position = p.id
      WHERE u.id = $1
      GROUP BY u.id, u.login, u.name, u.surname
    `;

    const employeeResult = await pool.query(employeeQuery, [newUserId]);
    
    // Фильтруем null из массива должностей
    const employeeWithPositions = {
      ...employeeResult.rows[0],
      positions: employeeResult.rows[0].positions.filter(p => p.id !== null)
    };

    res.json({
      success: true,
      message: 'Сотрудник успешно добавлен',
      employee: employeeWithPositions
    });

  } catch (error) {
    // Откатываем транзакцию в случае ошибки
    await pool.query('ROLLBACK');
    console.error('Ошибка добавления сотрудника:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при добавлении сотрудника'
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
        COUNT(DISTINCT CASE WHEN ul.datetime IS NOT NULL THEN ul.id_lesson END) as completed_lessons,
        COUNT(DISTINCT CASE WHEN l.type = 1 THEN l.id END) as total_lessons_video,
        COUNT(DISTINCT CASE WHEN l.type = 1 AND ul.id_lesson IS NOT NULL AND ul.datetime IS NOT NULL THEN l.id END) as completed_lessons_video,
        COUNT(DISTINCT CASE WHEN l.type = 3 THEN l.id END) as total_lessons_test,
        COUNT(DISTINCT CASE WHEN l.type = 3 AND ul.id_lesson IS NOT NULL THEN l.id END) as completed_lessons_test,
        COALESCE(SUM(l.scores), 0) as total_scores,
        COALESCE(SUM(ul.score), 0) as earned_scores,
        CASE 
          WHEN COUNT(DISTINCT CASE WHEN l.type = 3 AND ul.id_lesson IS NOT NULL THEN l.id END) > 0
          THEN ROUND(
            COALESCE(
              AVG(
                CASE 
                  WHEN l.type = 3 AND ul.id_lesson IS NOT NULL AND l.scores > 0 
                  THEN (ul.score * 100.0 / l.scores)
                END
              ), 0
            ), 2
          )
          ELSE 0 
        END as avg_test_score_percentage,
        MIN(ul.datetime) as start_date,
        MAX(ul.datetime) as last_activity
        FROM users_courses uc
        LEFT JOIN courses c ON uc.id_course = c.id
        LEFT JOIN lessons l ON c.id = l.id_course
        LEFT JOIN users_lessons ul ON l.id = ul.id_lesson AND ul.id_user = $1
        WHERE uc.id_user = $1
        GROUP BY c.id, c.name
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
      WHERE ul.id_user = $1 AND ul.datetime IS NOT NULL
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
    // Проверяем, что сотрудник существует и принадлежит той же компании
    const companyQuery = 'SELECT id_company FROM users WHERE id = $1';
    const companyResult = await pool.query(companyQuery, [userId]);

    if (companyResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Пользователь не найден'
      });
    }

    const companyId = companyResult.rows[0].id_company;

    // Проверяем, что сотрудник в той же компании и не является LPR
    const employeeQuery = `
      SELECT u.id 
      FROM users u
      WHERE u.id = $1 
        AND u.id_company = $2
        AND u.id != $3
        AND NOT EXISTS (
          SELECT 1 FROM users_positions up
          JOIN positions p ON up.id_position = p.id
          WHERE up.id_user = u.id AND p.name IN ('lpr', 'expert')
        )
    `;

    const employeeResult = await pool.query(employeeQuery, [employeeId, companyId, userId]);

    if (employeeResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Сотрудник не найден или доступ запрещен'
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

const deleteEmployee = async (req, res) => {
  const { employeeId } = req.params;
  const userId = req.user.id;

  try {
    // Проверяем, что сотрудник существует и принадлежит той же компании
    const companyQuery = 'SELECT id_company FROM users WHERE id = $1';
    const companyResult = await pool.query(companyQuery, [userId]);

    if (companyResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Пользователь не найден'
      });
    }

    const companyId = companyResult.rows[0].id_company;

    // Проверяем, что сотрудник в той же компании и не является LPR
    const employeeQuery = `
      SELECT u.id 
      FROM users u
      WHERE u.id = $1 
        AND u.id_company = $2
        AND u.id != $3
        AND NOT EXISTS (
          SELECT 1 FROM users_positions up
          JOIN positions p ON up.id_position = p.id
          WHERE up.id_user = u.id AND p.name = 'lpr'
        )
    `;

    const employeeResult = await pool.query(employeeQuery, [employeeId, companyId, userId]);

    if (employeeResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Сотрудник не найден, является LPR или доступ запрещен'
      });
    }

    // Начинаем транзакцию
    await pool.query('BEGIN');

    // 1. users_lessons (прогресс по урокам)
    await pool.query('DELETE FROM users_lessons WHERE id_user = $1', [employeeId]);
    
    // 2. users_courses (назначенные курсы)
    await pool.query('DELETE FROM users_courses WHERE id_user = $1', [employeeId]);
    
    // 3. users_positions (должности)
    await pool.query('DELETE FROM users_positions WHERE id_user = $1', [employeeId]);

    // 4. access (доступы)
    await pool.query('DELETE FROM access WHERE id_user = $1', [employeeId]);

    // 5. access (избранные)
    await pool.query('DELETE FROM users_favorite_courses WHERE id_user = $1', [employeeId]);
    
    // 6. users (сам пользователь)
    await pool.query('DELETE FROM users WHERE id = $1', [employeeId]);

    // Завершаем транзакцию
    await pool.query('COMMIT');

    res.json({
      success: true,
      message: 'Сотрудник и все связанные данные успешно удалены'
    });

  } catch (error) {
    // Откатываем транзакцию в случае ошибки
    await pool.query('ROLLBACK');
    console.error('Ошибка удаления сотрудника:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при удалении сотрудника'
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
        ARRAY_AGG(
          JSON_BUILD_OBJECT(
            'id', p.id,
            'name', p.name,
            'ru_name', p.ru_name
          )
        ) as positions,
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
      LEFT JOIN users_positions up ON u.id = up.id_user
      LEFT JOIN positions p ON up.id_position = p.id
      WHERE u.id = $1 AND u.id_company = $2
      GROUP BY u.id, u.login, u.name, u.surname
    `;

    const result = await pool.query(employeeQuery, [employeeId, companyId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Сотрудник не найден или доступ запрещен'
      });
    }

    const employee = result.rows[0];
    
    // Фильтруем null значения из массива должностей
    const filteredPositions = employee.positions ? employee.positions.filter(p => p.id !== null) : [];

    res.json({
      success: true,
      employee: {
        id: employee.id,
        login: employee.login,
        name: employee.name,
        surname: employee.surname,
        positions: filteredPositions,
        completed_courses_count: employee.completed_courses_count,
        user_courses_count: employee.user_courses_count
      }
    });

  } catch (error) {
    console.error('Ошибка получения данных сотрудника:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при получении данных сотрудника'
    });
  }
};

const getEmployeeUnassignedCourses = async (req, res) => {
  const { employeeId } = req.params;
  try {
    const query = `
      SELECT 
        c.id,
        c.name,
        p.ru_name
      FROM courses c
      JOIN courses_positions cp ON c.id = cp.id_course
      JOIN positions p ON cp.id_position = p.id
      JOIN users_positions up ON cp.id_position = up.id_position
      JOIN users u ON up.id_user = u.id
      WHERE up.id_user = $1
      AND c.id_type_user = u.id_type
      AND NOT EXISTS (
        SELECT 1 
        FROM users_courses uc 
        WHERE uc.id_course = c.id 
        AND uc.id_user = $1
      )
      GROUP BY c.id, c.name, p.ru_name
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

const updateEmployee = async (req, res) => {
  const { employeeId } = req.params;
  const { name, surname, login, positions, password, pageAccess } = req.body;
  const userId = req.user.id;

  try {
    // Проверяем права доступа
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

    // Проверяем, что сотрудник существует и принадлежит той же компании
    const employeeQuery = `
      SELECT id FROM users 
      WHERE id = $1 AND id_company = $2 AND id != $3
    `;
    const employeeResult = await pool.query(employeeQuery, [employeeId, companyId, userId]);

    if (employeeResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Сотрудник не найден или доступ запрещен'
      });
    }

    // Проверяем обязательные поля
    if (!name || !surname || !login || !positions || !Array.isArray(positions) || positions.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Все обязательные поля должны быть заполнены'
      });
    }
    
    const normalizedLogin = login.toLowerCase();

    // Проверяем уникальность логина (если он меняется)
    if (login) {
      const checkLoginQuery = `
        SELECT id FROM users 
        WHERE LOWER(login) = $1 AND id != $2
      `;
      const loginResult = await pool.query(checkLoginQuery, [normalizedLogin, employeeId]);

      if (loginResult.rows.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Логин уже занят'
        });
      }
    }

    // Начинаем транзакцию
    await pool.query('BEGIN');

    // Подготавливаем данные для обновления пользователя
    let updateFields = [];
    let updateValues = [];
    let paramCount = 1;

    if (name) {
      updateFields.push(`name = $${paramCount}`);
      updateValues.push(name);
      paramCount++;
    }

    if (surname) {
      updateFields.push(`surname = $${paramCount}`);
      updateValues.push(surname);
      paramCount++;
    }

    if (login) {
      updateFields.push(`login = $${paramCount}`);
      updateValues.push(login);
      paramCount++;
    }

    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      updateFields.push(`password = $${paramCount}`);
      updateValues.push(hashedPassword);
      paramCount++;
    }

    // Добавляем ID сотрудника в параметры
    updateValues.push(employeeId);

    // Выполняем обновление данных пользователя
    const updateUserQuery = `
      UPDATE users 
      SET ${updateFields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING id, login, name, surname
    `;

    const updateResult = await pool.query(updateUserQuery, updateValues);

    // Обновляем связи с должностями
    // 1. Удаляем старые связи
    await pool.query('DELETE FROM users_positions WHERE id_user = $1', [employeeId]);
    
    // 2. Добавляем новые связи
    for (const positionId of positions) {
      await pool.query(
        'INSERT INTO users_positions (id_user, id_position) VALUES ($1, $2)',
        [employeeId, positionId]
      );
    }

    // Обновляем права доступа к страницам
    // 1. Удаляем все существующие права доступа для сотрудника
    await pool.query('DELETE FROM access WHERE id_user = $1', [employeeId]);
    
    // 2. Добавляем новые права доступа из pageAccess
    if (pageAccess && Object.keys(pageAccess).length > 0) {
      for (const [pageId, accessId] of Object.entries(pageAccess)) {
        await pool.query(
          'INSERT INTO access (id_user, id_page, id_access) VALUES ($1, $2, $3)',
          [employeeId, pageId, accessId]
        );
      }
    }

    // Завершаем транзакцию
    await pool.query('COMMIT');

    // Получаем обновленные данные сотрудника с должностями
    const employeeWithPositionsQuery = `
      SELECT 
        u.id,
        u.login,
        u.name,
        u.surname,
        ARRAY_AGG(
          JSON_BUILD_OBJECT(
            'id', p.id,
            'ru_name', p.ru_name
          )
        ) as positions
      FROM users u
      LEFT JOIN users_positions up ON u.id = up.id_user
      LEFT JOIN positions p ON up.id_position = p.id
      WHERE u.id = $1
      GROUP BY u.id, u.login, u.name, u.surname
    `;

    const employeeResultFull = await pool.query(employeeWithPositionsQuery, [employeeId]);
    
    // Фильтруем null из массива должностей
    const employeeWithPositions = {
      ...employeeResultFull.rows[0],
      positions: employeeResultFull.rows[0].positions.filter(p => p.id !== null)
    };

    res.json({
      success: true,
      message: 'Данные сотрудника успешно обновлены',
      employee: employeeWithPositions
    });

  } catch (error) {
    // Откатываем транзакцию в случае ошибки
    await pool.query('ROLLBACK');
    console.error('Ошибка обновления сотрудника:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при обновлении сотрудника'
    });
  }
};

const getQuantityEmployees = async (req, res) => {
  const userId = req.user.id;

  const currentUserQuery = 'SELECT id_company FROM users WHERE id = $1';
  const currentUserResult = await pool.query(currentUserQuery, [userId]);
  const companyId = currentUserResult.rows[0].id_company;

  // Получаем количество сотрудников
  const countEmployeesQuery = `
    SELECT COUNT(DISTINCT up.id_user) as employee_count
    FROM users u
    LEFT JOIN users_positions up ON u.id = up.id_user
    WHERE u.id_company = $1
  `;
  const countResult = await pool.query(countEmployeesQuery, [companyId]);
  const employeeCount = parseInt(countResult.rows[0].employee_count);

  // Получаем лимит сотрудников из компании
  const companyQuery = `
    SELECT number_employees
    FROM companies
    WHERE id = $1
  `;
  const companyResult = await pool.query(companyQuery, [companyId]);
  const numberEmployees = parseInt(companyResult.rows[0]?.number_employees || 0);

  res.json({
    success: true,
    employeeCount: employeeCount,
    numberEmployees: numberEmployees
  }); 
}

const getEmployeeBirthdays = async (req, res) => {
  const userId = req.user.id;

  const currentUserQuery = 'SELECT id_company FROM users WHERE id = $1';
  const currentUserResult = await pool.query(currentUserQuery, [userId]);

  const employeeBirthdaysQuery = `
    SELECT id, name, surname, TO_CHAR(birthday, 'YYYY-MM-DD') as birthday
    FROM users u
    WHERE u.id_company = $1 AND birthday is NOT NULL
  `;
  const birthdayResult = await pool.query(employeeBirthdaysQuery, [currentUserResult.rows[0].id_company]);

  res.json({
    success: true,
    employeeBirthdays: birthdayResult.rows
  }); 
}

const getEmployeeRating = async (req, res) => {
  const userId = req.user.id;
  const currentUserQuery = 'SELECT id_company FROM users WHERE id = $1';
  const currentUserResult = await pool.query(currentUserQuery, [userId]);

  const employeeRatingQuery = `
    SELECT 
      u.id,
      u.name, 
      u.surname, 
      u.nickname,
      COALESCE(ul_scores.total_score, 0) as total_score
    FROM users u
    LEFT JOIN (
      SELECT 
        id_user,
        SUM(COALESCE(score, 0)) as total_score
      FROM users_lessons
      GROUP BY id_user
    ) ul_scores ON ul_scores.id_user = u.id
    WHERE u.id_company = $1 
      AND EXISTS (
        SELECT 1 
        FROM users_positions up 
        WHERE up.id_user = u.id 
          AND up.id_position NOT IN (1, 6)
      )
    ORDER BY total_score DESC
    LIMIT 5;
  `;
  const ratingResult = await pool.query(employeeRatingQuery, [currentUserResult.rows[0].id_company]);

  res.json({
    success: true,
    rating: ratingResult.rows
  }); 
}


const getEmployeeAccess = async (req, res) => {
  const { employeeId } = req.params;
  const userId = req.user.id;

  try {
    // Проверяем права доступа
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

    // Проверяем, что сотрудник существует и принадлежит той же компании
    const employeeQuery = `
      SELECT id FROM users 
      WHERE id = $1 AND id_company = $2
    `;
    const employeeResult = await pool.query(employeeQuery, [employeeId, companyId]);

    if (employeeResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Сотрудник не найден или доступ запрещен'
      });
    }

    // Получаем права доступа сотрудника
    const accessQuery = `
      SELECT id, id_page, id_access
      FROM access
      WHERE id_user = $1
    `;
    
    const accessResult = await pool.query(accessQuery, [employeeId]);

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

const resetEmployeeCourseProgress = async (req, res) => {
  const { employeeId, courseId } = req.params;
  const userId = req.user.id;

  try {
    // Проверяем, что сотрудник существует и принадлежит той же компании
    const companyQuery = 'SELECT id_company FROM users WHERE id = $1';
    const companyResult = await pool.query(companyQuery, [userId]);

    if (companyResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Пользователь не найден'
      });
    }

    const companyId = companyResult.rows[0].id_company;

    // Проверяем, что сотрудник в той же компании
    const employeeQuery = `
      SELECT u.id 
      FROM users u
      WHERE u.id = $1 
        AND u.id_company = $2
        AND u.id != $3
        AND NOT EXISTS (
          SELECT 1 FROM users_positions up
          JOIN positions p ON up.id_position = p.id
          WHERE up.id_user = u.id AND p.name IN ('lpr', 'expert')
        )
    `;

    const employeeResult = await pool.query(employeeQuery, [employeeId, companyId, userId]);

    if (employeeResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Сотрудник не найден или доступ запрещен'
      });
    }

    // Проверяем, что курс назначен сотруднику
    const courseCheckQuery = `
      SELECT id FROM users_courses 
      WHERE id_user = $1 AND id_course = $2
    `;
    const courseCheckResult = await pool.query(courseCheckQuery, [employeeId, courseId]);

    if (courseCheckResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Курс не назначен сотруднику'
      });
    }

    // Начинаем транзакцию
    await pool.query('BEGIN');

    // Удаляем прогресс сотрудника только по урокам этого курса
    const deleteProgressQuery = `
      DELETE FROM users_lessons 
      WHERE id_user = $1 
        AND id_lesson IN (
          SELECT id FROM lessons WHERE id_course = $2
        )
    `;
    await pool.query(deleteProgressQuery, [employeeId, courseId]);

    // Завершаем транзакцию
    await pool.query('COMMIT');

    res.json({
      success: true,
      message: 'Прогресс сотрудника по курсу успешно сброшен'
    });

  } catch (error) {
    await pool.query('ROLLBACK');
    console.error('Ошибка сброса прогресса по курсу:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при сбросе прогресса по курсу'
    });
  }
};

// Снятие курса с сотрудника
const unassignEmployeeCourse = async (req, res) => {
  const { employeeId, courseId } = req.params;
  const userId = req.user.id;

  try {
    // Проверяем, что сотрудник существует и принадлежит той же компании
    const companyQuery = 'SELECT id_company FROM users WHERE id = $1';
    const companyResult = await pool.query(companyQuery, [userId]);

    if (companyResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Пользователь не найден'
      });
    }

    const companyId = companyResult.rows[0].id_company;

    // Проверяем, что сотрудник в той же компании
    const employeeQuery = `
      SELECT u.id 
      FROM users u
      WHERE u.id = $1 
        AND u.id_company = $2
        AND u.id != $3
        AND NOT EXISTS (
          SELECT 1 FROM users_positions up
          JOIN positions p ON up.id_position = p.id
          WHERE up.id_user = u.id AND p.name IN ('lpr', 'expert')
        )
    `;

    const employeeResult = await pool.query(employeeQuery, [employeeId, companyId, userId]);

    if (employeeResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Сотрудник не найден или доступ запрещен'
      });
    }

    // Проверяем, что курс назначен сотруднику
    const courseCheckQuery = `
      SELECT id FROM users_courses 
      WHERE id_user = $1 AND id_course = $2
    `;
    const courseCheckResult = await pool.query(courseCheckQuery, [employeeId, courseId]);

    if (courseCheckResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Курс не назначен сотруднику'
      });
    }

    // Начинаем транзакцию
    await pool.query('BEGIN');

    // Удаляем запись о назначении курса
    await pool.query('DELETE FROM users_courses WHERE id_user = $1 AND id_course = $2', [employeeId, courseId]);

    // Завершаем транзакцию
    await pool.query('COMMIT');

    res.json({
      success: true,
      message: 'Курс успешно снят с сотрудника'
    });

  } catch (error) {
    await pool.query('ROLLBACK');
    console.error('Ошибка снятия курса:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера при снятии курса'
    });
  }
};

module.exports = {
  getEmployees,
  getPositions,
  addEmployee,
  getEmployeeCoursesWithProgress,
  getEmployeeActivity,
  resetEmployeeProgress,
  getEmployee,
  updateEmployee,
  deleteEmployee,
  getEmployeeUnassignedCourses,
  getQuantityEmployees,
  getEmployeeBirthdays,
  getEmployeeRating,
  getEmployeeAccess,
  resetEmployeeCourseProgress,
  unassignEmployeeCourse
};