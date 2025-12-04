# Avtokratiya Academy

Проект платформы для онлайн-обучения.

## Структура проекта

- `client/` - React фронтенд
- `server/` - Node.js + Express бэкенд
- `ecosystem.config.js` - конфигурация PM2
- `deploy.sh` - скрипт деплоя
- `setup-vps.sh` - скрипт настройки VPS
- `nginx.conf` - конфигурация Nginx

## Локальная разработка

```bash
# Установка зависимостей
npm run install-all

# Запуск в режиме разработки
npm run dev
# Или отдельно:
# cd client && npm start
# cd server && npm run dev