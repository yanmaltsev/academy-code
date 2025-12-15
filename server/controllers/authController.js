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
            query = `
                SELECT u.*, tu.name as type_name, u.id_type
                FROM users u 
                JOIN types_users tu ON u.id_type = tu.id 
                WHERE u.login = $1 AND tu.name = 'lpr'
            `;
            queryParams = [login];
        } else if (userType === 'employee') {
            query = `
                SELECT u.*, tu.name as type_name, u.id_type
                FROM users u 
                JOIN types_users tu ON u.id_type = tu.id 
                WHERE u.login = $1 AND (tu.name = 'master' OR tu.name = 'manager')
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
        const isPasswordValid = await bcrypt.compare(password, user.password);

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: 'Неверный логин или пароль'
            });
        }

        // Проверяем активность подписки
        let isSubscriptionActive = true;
        if (user.date_subscription) {
            const subscriptionDate = new Date(user.date_subscription);
            const expirationDate = new Date(subscriptionDate);
            expirationDate.setMonth(expirationDate.getMonth() + 1); // Добавляем месяц
            const currentDate = new Date();
            
            isSubscriptionActive = currentDate <= expirationDate;
            }
        else {
            isSubscriptionActive = false;
        }

        // Если подписка не активна, возвращаем ошибку
        if (!isSubscriptionActive) {
            return res.status(403).json({
                success: false,
                message: 'subscription_expired',
                user: {
                    id: user.id,
                    login: user.login,
                    type: user.type_name,
                    id_type: user.id_type
                }
            });
        }

        // Генерируем JWT токен
        const token = jwt.sign(
            { 
                id: user.id, 
                login: user.login, 
                type: user.type_name,
                id_type: user.id_type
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
                type: user.type_name,
                id_type: user.id_type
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