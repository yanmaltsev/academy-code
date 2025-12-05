const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/user');
const courseRoutes = require('./routes/courses');
const employeeRoutes = require('./routes/employees');
const lessonRoutes = require('./routes/lessons');
const testRoutes = require('./routes/tests');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? ['https://avto-kratiya.ru']
    : ['http://localhost:3000', 'http://localhost:5000'],
  credentials: true
}));

app.use(express.json());

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/lessons', lessonRoutes);
app.use('/api/tests', testRoutes);

// В зависимости от среды
if (process.env.NODE_ENV === 'production') {
  // В продакшене: обслуживаем статические файлы из сборки React
  app.use(express.static(path.join(__dirname, '../client/build')));
  
  // Все остальные запросы отправляем на React приложение
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/build', 'index.html'));
  });
} else {
  // В разработке: обслуживаем статические файлы из public
  app.use(express.static(path.join(__dirname, '../client/public')));
  
  // Для разработки React Router
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/public', 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Сервер запущен на порту ${PORT}`);
  console.log(`Режим: ${process.env.NODE_ENV || 'development'}`);
  if (process.env.DB_NAME) {
    console.log(`База данных: ${process.env.DB_NAME}`);
  }
});