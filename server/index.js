const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

// Подключаем маршруты
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');
const courseRoutes = require('./routes/courses');
const employeeRoutes = require('./routes/employees');
const lessonRoutes = require('./routes/lessons');
const testRoutes = require('./routes/tests');
const platformRoutes = require('./routes/platform');
const diskRoutes = require('./routes/disk');
const materialsRoutes = require('./routes/materials');
const companyRoutes = require('./routes/company');
const adminRoutes = require('./routes/admin');

// Telegram бот
let telegramBot = null;

const startTelegramBot = () => {
    try {
        // Токен бота из переменных окружения
        const botToken = process.env.TELEGRAM_BOT_TOKEN;
        
        if (!botToken) {
            console.log('TELEGRAM_BOT_TOKEN не задан. Бот не запущен.');
            return null;
        }

        // Импортируем и запускаем бота
        const PasswordResetBot = require('./telegram/verificationBot');
        telegramBot = new PasswordResetBot(botToken);
        
        console.log('Telegram бот успешно запущен');
        return telegramBot;
        
    } catch (error) {
        console.error('Ошибка запуска Telegram бота:', error);
        return null;
    }
};

const app = express();

const bot = startTelegramBot();
if (bot) {
    app.set('telegramBot', bot);
}
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
    origin: [
        'https://academy-avtokratiya.ru',
        'http://localhost:3000',
    ],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));
app.use(express.json());

// Тестовый эндпоинт
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development',
        server: 'Avtokratiya API'
    });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/lessons', lessonRoutes);
app.use('/api/tests', testRoutes);
app.use('/api/platform', platformRoutes);
app.use('/api/disk', diskRoutes);
app.use('/api/materials', materialsRoutes);
app.use('/api/company', companyRoutes);
app.use('/api/admin', adminRoutes);

// Обслуживание статических файлов
if (process.env.NODE_ENV === 'production') {
    // В продакшене отдаем статику из сборки React
    const buildPath = path.join(__dirname, '../client/build');

    // Проверяем, существует ли сборка
    const fs = require('fs');
    if (fs.existsSync(buildPath)) {
        app.use(express.static(buildPath));

        // Все остальные GET запросы отправляем на React
        app.get('*', (req, res) => {
            // Но НЕ API запросы!
            if (req.path.startsWith('/api/')) {
                return res.status(404).json({ error: 'API route not found' });
            }
            res.sendFile(path.join(buildPath, 'index.html'));
        });
    } else {
        console.warn('React сборка не найдена:', buildPath);
    }
} else {
    // В разработке
    app.use(express.static(path.join(__dirname, '../client/public')));
    app.get('*', (req, res) => {
        res.sendFile(path.join(__dirname, '../client/public', 'index.html'));
    });
}

// Обработка ошибок 404 для API
app.use('/api/*', (req, res) => {
    res.status(404).json({ error: 'API route not found' });
});

app.listen(PORT, () => {
    console.log(`Сервер запущен на порту ${PORT}`);
    console.log(`Режим: ${process.env.NODE_ENV || 'development'}`);
    console.log(`База данных: ${process.env.DB_NAME || 'not configured'}`);
    if (bot) {
        console.log('Telegram бот готов к работе');
    }
});