const pool = require('../config/database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');

// Настройка транспортера для отправки писем
const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    secure: process.env.SMTP_SECURE,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD
    },
    tls: {
        rejectUnauthorized: false
    },
    connectionTimeout: 30000,
    greetingTimeout: 30000,
    socketTimeout: 30000
});

const authUser = async (req, res) => {
    const { login, password, userType } = req.body;

    try {
        if (!login || !password || !userType) {
            return res.status(400).json({
                success: false,
                message: 'Все поля обязательны для заполнения'
            });
        }

        let userQuery;
        let userQueryParams;

        const normalizedLogin = login.toLowerCase();

        if (userType === 'lpr') {
            userQuery = `
                SELECT 
                    u.*,
                    p.name as position_name,
                    p.id as position_id
                FROM users u
                LEFT JOIN users_positions up ON u.id = up.id_user
                LEFT JOIN positions p ON up.id_position = p.id
                WHERE LOWER(u.login) = $1 AND p.name IN ('lpr', 'expert')
                LIMIT 1
            `;
            userQueryParams = [normalizedLogin];
        } else if (userType === 'employee') {
            userQuery = `
                SELECT 
                    u.*,
                    p.name as position_name,
                    p.id as position_id
                FROM users u
                LEFT JOIN users_positions up ON u.id = up.id_user
                LEFT JOIN positions p ON up.id_position = p.id
                WHERE LOWER(u.login) = $1 AND p.name != 'lpr'
                LIMIT 1
            `;
            userQueryParams = [normalizedLogin];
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

        try {
            const updateLastSeansQuery = `
                UPDATE users 
                SET last_seans = CURRENT_TIMESTAMP
                WHERE id = $1
            `;
            await pool.query(updateLastSeansQuery, [user.id]);
        } catch (updateError) {
            console.error('Ошибка обновления last_seans:', updateError);
        }

        // Генерируем JWT токен
        const token = jwt.sign(
            { 
                id: user.id, 
                login: Buffer.from(user.login || '').toString('base64'),
                company_id: user.id_company,
                positions: userPositions.map(p => p.id),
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
                company_id: user.id_company,
                positions: userPositions,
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

const registerUser = async (req, res) => {
    const { name, email, password, partner } = req.body;

    try {
        // Валидация входных данных
        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Все поля обязательны для заполнения'
            });
        }

        // Приведение email к нижнему регистру
        const normalizedEmail = email.toLowerCase();

        // Проверка существования пользователя с таким логином (в нижнем регистре)
        const existingUser = await pool.query(
            'SELECT * FROM users WHERE LOWER(login) = $1',
            [normalizedEmail]
        );
        if (existingUser.rows.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Пользователь с таким email уже существует'
            });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                success: false,
                message: 'Неверный формат email'
            });
        }

        const typeUser = await pool.query(
            'SELECT * FROM types_users WHERE name = $1',
            [partner]
        );
        let id_type = 1;
        if (typeUser.rows.length > 0)
            id_type = typeUser.rows[0].id;

        // Начинаем транзакцию
        await pool.query('BEGIN');

        // 1. Создаем компанию
        const companyQuery = `
            INSERT INTO companies (name) 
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
                name,
                id_company,
                email_confirmation,
                id_type,
                unlimited,
                onboarding
            ) 
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
            RETURNING id, login, name, id_company
        `;

        const userResult = await pool.query(userQuery, [
            email,
            hashedPassword,
            name,
            companyId,
            false,
            id_type,
            false,
            true
        ]);

        const newUser = userResult.rows[0];
        
        await pool.query(
            'INSERT INTO users_positions (id_user, id_position) VALUES ($1, $2)',
            [newUser.id, 1]
        );

        // Завершаем транзакцию
        await pool.query('COMMIT');

        
        // 4. Отправляем данные во внешний API
        let apiResponse = null;
        
        try {
            const apiKey = 'E6U0CWeYZwBt9c5Cgli3xD3OATfGFMh6y8ZpDByN';
            const apiUrl = 'https://api.club-avtokratiya.ru/w/users/platform';
            
            const requestBody = {
                platform_id: newUser.id,
                email: email,
                password: password
            };
            
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 10000);
            
            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'api-key': apiKey
                },
                body: JSON.stringify(requestBody),
                signal: controller.signal
            });
            
            clearTimeout(timeoutId);
            
            if (response.ok) {
                apiResponse = await response.json();
                console.log('Ответ от внешнего API:', apiResponse);
            } else {
                console.error('Ошибка API:', response.status, await response.text());
            }
            
        } catch (error) {
            if (error.name === 'AbortError') {
                console.error('Таймаут: API не ответил за 10 секунд');
            } else {
                console.error('Ошибка при отправке во внешний API:', error.message);
            }
        }

        // Создаем JWT токен с id пользователя для подтверждения email
        const jwt = require('jsonwebtoken');
        const confirmationToken = jwt.sign(
            { 
                userId: newUser.id,
                email: email,
                purpose: 'email_confirmation'
            },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        // Отправляем письмо для подтверждения email
        const confirmationUrl = `${process.env.FRONTEND_URL}/confirm-email?token=${confirmationToken}`;
        
        const mailOptions = {
            from: `"${process.env.SMTP_FROM_NAME}" <${process.env.SMTP_FROM_EMAIL}>`,
            to: email,
            subject: 'Подтверждение регистрации',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2>Добро пожаловать в Академию Автократии, ${name}!</h2>
                    <p>Благодарим вас за регистрацию в нашем сервисе.</p>
                    <p>Пожалуйста, подтвердите ваш адрес электронной почты.</p>
                    <p></p>
                    <p>
                        <a href="${confirmationUrl}" style="background: #DDA000;
                                                            color: white;
                                                            border: none;
                                                            text-decoration: none;
                                                            font-size: 16px;
                                                            line-height: 22px;
                                                            padding: 13px 25px;
                                                            border-radius: 50px;
                                                            cursor: pointer;
                                                            display: inline-block;">
                            Подтвердить email
                        </a>
                    </p>
                    <p></p>
                    <p>Или перейдите по ссылке: <a href="${confirmationUrl}">${confirmationUrl}</a></p>
                    <p>Ссылка действительна в течение 24 часов.</p>
                    <hr>
                    <p style="font-size: 12px; color: #666;">Если вы не регистрировались на нашем сайте, просто проигнорируйте это письмо.</p>
                </div>
            `
        };

        try {
            await transporter.sendMail(mailOptions);
            console.log(`Ссылка на подтверждение отправлена на почту ${email}`);
        } catch (emailError) {
            console.error('Error sending confirmation email:', emailError);
        }

        // Возвращаем успешный ответ
        res.status(201).json({
            success: true,
            message: 'Пользователь успешно зарегистрирован. На почту отправлено письмо для подтверждения.',
            user: {
                id: newUser.id,
                login: newUser.login,
                name: newUser.name,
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

const confirmEmail = async (req, res) => {
    const { token } = req.query;
    const jwt = require('jsonwebtoken');

    try {
        if (!token) {
            return res.status(400).json({
                success: false,
                message: 'Токен подтверждения отсутствует'
            });
        }

        // Верифицируем JWT токен
        let decoded;
        try {
            decoded = jwt.verify(token, process.env.JWT_SECRET);
        } catch (jwtError) {
            return res.status(400).json({
                success: false,
                message: 'Недействительный или просроченный токен подтверждения'
            });
        }

        // Проверяем, что токен именно для подтверждения email
        if (decoded.purpose !== 'email_confirmation') {
            return res.status(400).json({
                success: false,
                message: 'Неверный тип токена'
            });
        }

        const userId = decoded.userId;
        const email = decoded.email;
        const normalizedEmail = email.toLowerCase();

        // Проверяем, существует ли пользователь
        const userResult = await pool.query(
            'SELECT * FROM users WHERE id = $1 AND LOWER(login) = $2',
            [userId, normalizedEmail]
        );

        if (userResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Пользователь не найден'
            });
        }

        const user = userResult.rows[0];

        // Проверяем, не подтвержден ли уже email
        if (user.email_confirmation === true) {
            return res.json({
                success: true,
                message: 'Email уже подтвержден'
            });
        }

        // Подтверждаем email
        await pool.query(
            'UPDATE users SET email_confirmation = true WHERE id = $1',
            [userId]
        );

        res.json({
            success: true,
            message: 'Email успешно подтвержден'
        });

    } catch (error) {
        console.error('Error confirming email:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка при подтверждении email'
        });
    }
};

const resendConfirmation = async (req, res) => {
    const { email } = req.body;
    const jwt = require('jsonwebtoken');

    try {
        if (!email) {
            return res.status(400).json({
                success: false,
                message: 'Email обязателен'
            });
        }
        
        const normalizedEmail = email.toLowerCase();

        // Ищем пользователя с неподтвержденным email
        const userResult = await pool.query(
            'SELECT * FROM users WHERE LOWER(login) = $1 AND email_confirmation = false',
            [normalizedEmail]
        );

        if (userResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Пользователь не найден или уже подтвержден'
            });
        }

        const user = userResult.rows[0];
        
        // Создаем новый JWT токен
        const confirmationToken = jwt.sign(
            { 
                userId: user.id,
                email: user.login,
                purpose: 'email_confirmation'
            },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        // Отправляем письмо
        const confirmationUrl = `${process.env.FRONTEND_URL}/confirm-email?token=${confirmationToken}`;
        
        const mailOptions = {
            from: `"${process.env.SMTP_FROM_NAME}" <${process.env.SMTP_FROM_EMAIL}>`,
            to: email,
            subject: 'Подтверждение регистрации',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2>Подтверждение регистрации</h2>
                    <p>Пожалуйста, подтвердите ваш адрес электронной почты.</p>
                    <p></p>
                    <p>
                        <a href="${confirmationUrl}" style="background: #DDA000;
                                                            color: white;
                                                            border: none;
                                                            text-decoration: none;
                                                            font-size: 16px;
                                                            line-height: 22px;
                                                            padding: 13px 25px;
                                                            border-radius: 50px;
                                                            cursor: pointer;
                                                            display: inline-block;">
                            Подтвердить email
                        </a>
                    </p>
                    <p></p>
                    <p>Или перейдите по ссылке: <a href="${confirmationUrl}">${confirmationUrl}</a></p>
                    <p>Ссылка действительна в течение 24 часов.</p>
                    <hr>
                    <p style="font-size: 12px; color: #666;">Если вы не регистрировались на нашем сайте, просто проигнорируйте это письмо.</p>
                </div>
            `
        };

        await transporter.sendMail(mailOptions);

        res.json({
            success: true,
            message: 'Письмо отправлено повторно'
        });

    } catch (error) {
        console.error('Error resending confirmation:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка при отправке письма'
        });
    }
};

const authenticateApiKey = (req, res, next) => {
    const apiKey = req.headers['x-api-key'] || req.query.api_key;
    
    if (!apiKey) {
        return res.status(401).json({ 
            success: false, 
            message: 'API ключ отсутствует' 
        });
    }
    
    if (apiKey === process.env.BOT_API_KEY) {
        next();
    } else {
        return res.status(403).json({ 
            success: false, 
            message: 'Недействительный API ключ' 
        });
    }
};

const registerUserViaBot = async (req, res) => {
    const { 
        email, 
        password 
    } = req.body;

    try {
        // Если предоставлен email, проверяем его уникальность
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                success: false,
                message: 'Неверный формат email'
            });
        }

        const normalizedEmail = email.toLowerCase();
        
        const existingEmail = await pool.query(
            'SELECT * FROM users WHERE LOWER(login) = $1',
            [normalizedEmail]
        );
        
        if (existingEmail.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'Пользователь с таким email уже существует'
            });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Начинаем транзакцию
        await pool.query('BEGIN');

        const companyQuery = `
            INSERT INTO companies (name) 
            VALUES ('Название компании') 
            RETURNING id
        `;
        
        const companyResult = await pool.query(companyQuery);
        const companyId = companyResult.rows[0].id;

        // Создаем пользователя
        const userQuery = `
            INSERT INTO users (
                login,
                password,
                id_company,
                email_confirmation,
                id_type,
                unlimited,
                onboarding
            ) 
            VALUES ($1, $2, $3, $4, $5, $6, $7) 
            RETURNING id, login, name, id_company
        `;

        const userResult = await pool.query(userQuery, [
            email,
            hashedPassword,
            companyId,
            true,
            1,
            false,
            true
        ]);

        const newUser = userResult.rows[0];
        
        await pool.query(
            'INSERT INTO users_positions (id_user, id_position) VALUES ($1, $2)',
            [newUser.id, 1]
        );

        // Завершаем транзакцию
        await pool.query('COMMIT');

        // Отправляем данные боту (через API ответа)
        res.status(201).json({
            success: true,
            message: 'Регистрация успешно завершена',
            user: {
                id: newUser.id,
                login: newUser.login,
                company_id: newUser.id_company,
            }
        });

    } catch (error) {
        // Откатываем транзакцию в случае ошибки
        await pool.query('ROLLBACK');
        
        console.error('Ошибка регистрации через бота:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера при регистрации через бота'
        });
    }
};

// Запрос на смену пароля (отправка письма)
const forgotPassword = async (req, res) => {
    const { email } = req.body;
    const jwt = require('jsonwebtoken');

    try {
        if (!email) {
            return res.status(400).json({
                success: false,
                message: 'Email обязателен'
            });
        }

        const normalizedEmail = email.toLowerCase();

        // Ищем пользователя с таким email
        const userResult = await pool.query(
            'SELECT * FROM users WHERE LOWER(login) = $1',
            [normalizedEmail]
        );

        if (userResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Пользователь с таким email не найден'
            });
        }

        const user = userResult.rows[0];

        // Создаем JWT токен для смены пароля
        const resetToken = jwt.sign(
            {
                userId: user.id,
                email: user.login,
                purpose: 'password_reset'
            },
            process.env.JWT_SECRET,
            { expiresIn: '1h' } // Токен действителен 1 час
        );

        // Отправляем письмо со ссылкой для сброса пароля
        const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;

        const mailOptions = {
            from: `"${process.env.SMTP_FROM_NAME}" <${process.env.SMTP_FROM_EMAIL}>`,
            to: email,
            subject: 'Сброс пароля',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2>Сброс пароля</h2>
                    <p>Вы запросили сброс пароля для установки нового пароля.</p>
                    <p></p>
                    <p>
                        <a href="${resetUrl}" style="background: #DDA000;
                                                    color: white;
                                                    border: none;
                                                    text-decoration: none;
                                                    font-size: 16px;
                                                    line-height: 22px;
                                                    padding: 13px 25px;
                                                    border-radius: 50px;
                                                    cursor: pointer;
                                                    display: inline-block;">
                            Сбросить пароль
                        </a>
                    </p>
                    <p></p>
                    <p>Или перейдите по ссылке: <a href="${resetUrl}">${resetUrl}</a></p>
                    <p>Ссылка действительна в течение 1 часа.</p>
                    <hr>
                    <p style="font-size: 12px; color: #666;">Если вы не запрашивали сброс пароля, просто проигнорируйте это письмо.</p>
                </div>
            `
        };

        await transporter.sendMail(mailOptions);

        res.json({
            success: true,
            message: 'Письмо для сброса пароля отправлено на ваш email'
        });

    } catch (error) {
        console.error('Error sending reset password email:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка при отправке письма'
        });
    }
};

// Подтверждение смены пароля (установка нового пароля)
const resetPassword = async (req, res) => {
    const { token, newPassword } = req.body;
    const jwt = require('jsonwebtoken');

    try {
        if (!token || !newPassword) {
            return res.status(400).json({
                success: false,
                message: 'Токен и новый пароль обязательны'
            });
        }

        // Верифицируем JWT токен
        let decoded;
        try {
            decoded = jwt.verify(token, process.env.JWT_SECRET);
        } catch (jwtError) {
            return res.status(400).json({
                success: false,
                message: 'Недействительный или просроченный токен'
            });
        }

        // Проверяем, что токен именно для сброса пароля
        if (decoded.purpose !== 'password_reset') {
            return res.status(400).json({
                success: false,
                message: 'Неверный тип токена'
            });
        }

        const userId = decoded.userId;

        // Проверяем, существует ли пользователь
        const userResult = await pool.query(
            'SELECT * FROM users WHERE id = $1',
            [userId]
        );

        if (userResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Пользователь не найден'
            });
        }

        const user = userResult.rows[0];
        const email = user.login;

        // Хешируем новый пароль
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(newPassword, salt);

        // Обновляем пароль в базе данных
        await pool.query(
            'UPDATE users SET password = $1 WHERE id = $2',
            [hashedPassword, userId]
        );

        try {
            const apiKey = 'E6U0CWeYZwBt9c5Cgli3xD3OATfGFMh6y8ZpDByN';
            const apiUrl = 'https://api.club-avtokratiya.ru/w/users/platform';
            
            const requestBody = {
                platform_id: userId,
                email: user.login,
                password: newPassword
            };
            
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 10000);
            
            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'api-key': apiKey
                },
                body: JSON.stringify(requestBody),
                signal: controller.signal
            });
            
            clearTimeout(timeoutId);
            
            if (!response.ok) {
                console.error('Ошибка API при обновлении пароля:', response.status, await response.text());
            }
            
        } catch (apiError) {
            if (apiError.name === 'AbortError') {
                console.error('Таймаут: API не ответил за 10 секунд');
            } else {
                console.error('Ошибка при отправке пароля во внешний API:', apiError.message);
            }
        }

        // Отправляем подтверждение на почту
        const mailOptions = {
            from: `"${process.env.SMTP_FROM_NAME}" <${process.env.SMTP_FROM_EMAIL}>`,
            to: email,
            subject: 'Пароль успешно изменен',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2>Пароль успешно изменен</h2>
                    <p>Ваш пароль для учетной записи был успешно изменен.</p>
                    <p>Если вы не меняли пароль, немедленно свяжитесь с поддержкой.</p>
                    <hr>
                    <p style="font-size: 12px; color: #666;">Это автоматическое письмо, пожалуйста, не отвечайте на него.</p>
                </div>
            `
        };

        await transporter.sendMail(mailOptions);

        res.json({
            success: true,
            message: 'Пароль успешно изменен'
        });

    } catch (error) {
        console.error('Error resetting password:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка при смене пароля'
        });
    }
};

// Проверка токена сброса пароля
const verifyResetToken = async (req, res) => {
    const { token } = req.query;
    const jwt = require('jsonwebtoken');

    try {
        if (!token) {
            return res.status(400).json({
                success: false,
                message: 'Токен отсутствует'
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (decoded.purpose !== 'password_reset') {
            return res.status(400).json({
                success: false,
                message: 'Неверный тип токена'
            });
        }

        res.json({
            success: true,
            message: 'Токен действителен'
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: 'Недействительный или просроченный токен'
        });
    }
};

module.exports = {
    authUser,
    registerUser,
    confirmEmail,
    authenticateApiKey,
    resendConfirmation,
    registerUserViaBot,
    resetPassword,
    forgotPassword,
    verifyResetToken
};