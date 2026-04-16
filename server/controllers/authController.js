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

        // Сначала получаем пользователя по логину, чтобы узнать platform_id
        let userQuery;
        let userQueryParams;

        if (userType === 'lpr') {
            userQuery = `
                SELECT 
                    u.*,
                    p.name as position_name,
                    p.id as position_id
                FROM users u
                LEFT JOIN users_positions up ON u.id = up.id_user
                LEFT JOIN positions p ON up.id_position = p.id
                WHERE u.login = $1 AND p.name = 'lpr'
                LIMIT 1
            `;
            userQueryParams = [login];
        } else if (userType === 'employee') {
            userQuery = `
                SELECT 
                    u.*,
                    p.name as position_name,
                    p.id as position_id
                FROM users u
                LEFT JOIN users_positions up ON u.id = up.id_user
                LEFT JOIN positions p ON up.id_position = p.id
                WHERE u.login = $1 AND p.name != 'lpr'
                LIMIT 1
            `;
            userQueryParams = [login];
        } else {
            return res.status(400).json({
                success: false,
                message: 'Неверный тип пользователя'
            });
        }

        const userResult = await pool.query(userQuery, userQueryParams);

        if (userResult.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Пользователь не найден'
            });
        }

        const user = userResult.rows[0];
        
        // Проверяем пароль
        const isPasswordValid = await bcrypt.compare(password, user.password);

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: 'Неверный логин или пароль'
            });
        }

        // Получаем данные о подписке из внешнего API
        let subscriptionStartDate = null;
        let subscriptionEndDate = null;
        
        if (user.id) {
            try {
                const apiKey = 'E6U0CWeYZwBt9c5Cgli3xD3OATfGFMh6y8ZpDByN';
                const response = await fetch(`https://api.club-avtokratiya.ru/w/subscriptions?platform_id=${user.id}&limit=1`, {
                    method: 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                        'api-key': apiKey
                    }
                });

                if (response.ok) {
                    const subscriptions = await response.json();
                    if (subscriptions && subscriptions.length > 0) {
                        const latestSubscription = subscriptions[0];
                        // Форматируем даты в YYYY-MM-DD HH:mm:ss
                        if (latestSubscription.start_date) {
                            const startDate = new Date(latestSubscription.start_date);
                            subscriptionStartDate = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, '0')}-${String(startDate.getDate()).padStart(2, '0')} ${String(startDate.getHours()).padStart(2, '0')}:${String(startDate.getMinutes()).padStart(2, '0')}:${String(startDate.getSeconds()).padStart(2, '0')}`;
                        }
                        if (latestSubscription.end_date) {
                            const endDate = new Date(latestSubscription.end_date);
                            subscriptionEndDate = `${endDate.getFullYear()}-${String(endDate.getMonth() + 1).padStart(2, '0')}-${String(endDate.getDate()).padStart(2, '0')} ${String(endDate.getHours()).padStart(2, '0')}:${String(endDate.getMinutes()).padStart(2, '0')}:${String(endDate.getSeconds()).padStart(2, '0')}`;
                        }
                    }
                } else if (response.status === 404) {
                    console.log('Пользователь не найден в API подписок');
                }
            } catch (apiError) {
                console.error('Ошибка получения данных подписки из API:', apiError);
            }
        }

        // Обновляем даты подписки в базе данных, если они получены из API
        if (subscriptionStartDate && subscriptionEndDate) {
            // Обновляем дату подписки у самого пользователя
            const updateQuery = `
                UPDATE users 
                SET date_subscription = $1, date_unsubscription = $2
                WHERE id = $3
                RETURNING id, login, date_subscription, date_unsubscription, id_company
            `;
            const result = await pool.query(updateQuery, [subscriptionStartDate, subscriptionEndDate, user.id]);
            const updatedUser = result.rows[0];

            // Обновляем даты подписки у всех сотрудников компании
            if (updatedUser.id_company) {
                const updateQueryEmployees = `
                    UPDATE users 
                    SET date_subscription = $1, date_unsubscription = $2
                    WHERE id_company = $3
                `;
                await pool.query(updateQueryEmployees, [subscriptionStartDate, subscriptionEndDate, updatedUser.id_company]);
            }
        }

        // Получаем обновленные данные пользователя с форматированием дат
        const finalQuery = `
            SELECT 
                u.*,
                TO_CHAR(u.date_subscription, 'YYYY-MM-DD') as date_subscription_formatted,
                TO_CHAR(u.date_unsubscription, 'YYYY-MM-DD') as date_unsubscription_formatted,
                TO_CHAR(u.birthday, 'YYYY-MM-DD') as birthday_formatted,
                p.name as position_name,
                p.id as position_id
            FROM users u
            LEFT JOIN users_positions up ON u.id = up.id_user
            LEFT JOIN positions p ON up.id_position = p.id
            WHERE u.id = $1
            LIMIT 1
        `;
        
        const finalResult = await pool.query(finalQuery, [user.id]);
        const finalUser = finalResult.rows[0];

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
        if (finalUser.date_unsubscription) {
            const unsubscriptionDate = new Date(finalUser.date_unsubscription);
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
                    id: finalUser.id,
                    login: finalUser.login,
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
            await pool.query(updateLastSeansQuery, [finalUser.id]);
        } catch (updateError) {
            console.error('Ошибка обновления last_seans:', updateError);
        }

        // Генерируем JWT токен
        const token = jwt.sign(
            { 
                id: finalUser.id, 
                login: finalUser.login,
                company_id: finalUser.id_company,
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
                id: finalUser.id,
                login: finalUser.login,
                name: finalUser.name,
                surname: finalUser.surname,
                positions: userPositions,
                company_id: finalUser.id_company,
                date_subscription: finalUser.date_subscription_formatted,
                date_unsubscription: finalUser.date_unsubscription_formatted,
                birthday: finalUser.birthday_formatted,
                id_type: finalUser.id_type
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