const pool = require('../config/database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const authUser = async (req, res) => {
    const { login, password, userType } = req.body;

    try {
        if (!login || !password || !userType) {
            return res.status(400).json({
                success: false,
                message: 'Все поля обязательны для заполнения'
            });
        }

        let query;
        let queryParams;

        if (userType === 'lpr') {
            // Для LPR проверяем наличие соответствующей должности в users_positions
            query = `
                SELECT 
                    u.*,
                    p.name as position_name,
                    p.id as position_id,
                    TO_CHAR(u.birthday, 'YYYY-MM-DD') as birthday_formatted
                FROM users u
                LEFT JOIN users_positions up ON u.id = up.id_user
                LEFT JOIN positions p ON up.id_position = p.id
                WHERE u.login = $1 AND p.name = 'lpr'
                LIMIT 1
            `;
            queryParams = [login];
        } else if (userType === 'employee') {
            // Для сотрудника - любые должности кроме lpr
            query = `
                SELECT 
                    u.*,
                    p.name as position_name,
                    p.id as position_id,
                    TO_CHAR(u.birthday, 'YYYY-MM-DD') as birthday_formatted
                FROM users u
                LEFT JOIN users_positions up ON u.id = up.id_user
                LEFT JOIN positions p ON up.id_position = p.id
                WHERE u.login = $1 AND p.name != 'lpr'
                LIMIT 1
            `;
            queryParams = [login];
        } else {
            return res.status(400).json({
                success: false,
                message: 'Неверный тип пользователя'
            });
        }

        const result = await pool.query(query, queryParams);

        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Пользователь не найден'
            });
        }

        const user = result.rows[0];
        
        // Проверяем пароль
        const isPasswordValid = await bcrypt.compare(password, user.password);

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: 'Неверный логин или пароль'
            });
        }

        // Получаем все должности пользователя
        const positionsQuery = `
            SELECT 
                p.id,
                p.name,
                p.ru_name
            FROM users_positions up
            JOIN positions p ON up.id_position = p.id
            WHERE up.id_user = $1
            ORDER BY p.id
        `;
        
        const positionsResult = await pool.query(positionsQuery, [user.id]);
        const userPositions = positionsResult.rows;

        // Проверяем активность подписки
        let isSubscriptionActive = true;
        if (user.date_unsubscription) {
            const unsubscriptionDate = new Date(user.date_unsubscription);
            const expirationDate = new Date(unsubscriptionDate);
            const currentDate = new Date();
            
            isSubscriptionActive = currentDate <= expirationDate;
        } else {
            isSubscriptionActive = false;
        }

        // Если подписка не активна
        if (!isSubscriptionActive) {
            return res.status(403).json({
                success: false,
                message: 'subscription_expired',
                user: {
                    id: user.id,
                    login: user.login,
                    positions: userPositions
                }
            });
        }

        try {
            const updateLastSeansQuery = `
                UPDATE users 
                SET last_seans = CURRENT_TIMESTAMP
                WHERE id = $1
            `;
            await pool.query(updateLastSeansQuery, [user.id]);
        } catch (updateError) {
            console.error('Ошибка обновления last_seans:', updateError);
            // Не прерываем авторизацию из-за этой ошибки
        }

        // Генерируем JWT токен
        const token = jwt.sign(
            { 
                id: user.id, 
                login: user.login,
                company_id: user.id_company,
                positions: userPositions.map(p => p.id),
            },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            success: true,
            message: 'Авторизация успешна',
            token,
            user: {
                id: user.id,
                login: user.login,
                name: user.name,
                surname: user.surname,
                positions: userPositions,
                company_id: user.id_company,
                date_subscription: user.date_subscription,
                birthday: user.birthday_formatted
            }
        });

    } catch (error) {
        console.error('Ошибка авторизации:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера при авторизации'
        });
    }
};

const registerUser = async (req, res) => {
    const { login, password, date_subscription, date_unsubscription } = req.body;

    try {
        // Валидация входных данных
        if (!login || !password || !date_subscription || !date_unsubscription) {
            return res.status(400).json({
                success: false,
                message: 'Все поля обязательны для заполнения'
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

        // Проверка существования пользователя с таким логином
        const existingUser = await pool.query(
            'SELECT * FROM users WHERE login = $1',
            [login]
        );

        if (existingUser.rows.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Пользователь с таким логином уже существует'
            });
        }

        // Начинаем транзакцию
        await pool.query('BEGIN');

        // 1. Создаем компанию
        const companyQuery = `
            INSERT INTO company (name) 
            VALUES ('Название компании') 
            RETURNING id
        `;
        
        const companyResult = await pool.query(companyQuery);
        const companyId = companyResult.rows[0].id;

        // 2. Хешируем пароль
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // 3. Создаем пользователя
        const userQuery = `
            INSERT INTO users (
                login, 
                password, 
                date_subscription,
                date_unsubscription,
                id_company
            ) 
            VALUES ($1, $2, $3, $4, $5) 
            RETURNING *
        `;

        const userResult = await pool.query(userQuery, [
            login,
            hashedPassword,
            date_subscription,
            date_unsubscription,
            companyId
        ]);

        const newUser = userResult.rows[0];
        
        await pool.query(
            'INSERT INTO users_positions (id_user, id_position) VALUES ($1, $2)',
            [newUser.id, 1]
        );

        // Завершаем транзакцию
        await pool.query('COMMIT');

        // Возвращаем успешный ответ
        res.status(201).json({
            success: true,
            message: 'Пользователь успешно зарегистрирован',
            user: {
                id: newUser.id,
                login: newUser.login,
                date_subscription: newUser.date_subscription,
                date_unsubscription: newUser.date_unsubscription,
                company_id: newUser.id_company
            }
        });

    } catch (error) {
        // Откатываем транзакцию в случае ошибки
        await pool.query('ROLLBACK');
        
        console.error('Ошибка регистрации:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера при регистрации пользователя'
        });
    }
};

module.exports = {
    authUser,
    registerUser
};