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
                    p.id as position_id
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
                    p.id as position_id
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
        if (user.date_subscription) {
            const subscriptionDate = new Date(user.date_subscription);
            const expirationDate = new Date(subscriptionDate);
            expirationDate.setMonth(expirationDate.getMonth() + 1);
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

        // Генерируем JWT токен
        const token = jwt.sign(
            { 
                id: user.id, 
                login: user.login,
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
                date_subscription: user.date_subscription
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

module.exports = {
    authUser
};