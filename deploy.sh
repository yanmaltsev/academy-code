#!/bin/bash

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${YELLOW}=== Начало деплоя Avtokratiya ===${NC}"

# Проверяем, выполняется ли скрипт из корневой директории
if [ ! -f "package.json" ]; then
    echo -e "${RED}Ошибка: Запустите скрипт из корневой директории проекта${NC}"
    exit 1
fi

echo -e "${GREEN}1. Получение последних изменений из Git...${NC}"
git pull origin main

echo -e "${GREEN}2. Установка зависимостей клиента...${NC}"
cd client
npm ci --only=production

echo -e "${GREEN}3. Сборка React приложения...${NC}"
npm run build

echo -e "${GREEN}4. Установка зависимостей сервера...${NC}"
cd ../server
npm ci --only=production

echo -e "${GREEN}6. Перезапуск приложения через PM2...${NC}"
cd ..
pm2 restart ecosystem.config.js --env production

echo -e "${GREEN}7. Проверка статуса приложения...${NC}"
pm2 status avtokratiya-api

echo -e "${YELLOW}=== Деплой завершен ===${NC}"
echo -e "Приложение доступно по адресу: https://academy-avtokratiya.ru"
echo -e "Логи: pm2 logs avtokratiya-api"