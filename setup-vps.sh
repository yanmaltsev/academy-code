#!/bin/bash

# Скрипт для первоначальной настройки VPS

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${YELLOW}=== Настройка VPS для Avtokratiya ===${NC}"

# 1. Обновление системы
echo -e "${GREEN}1. Обновление системы...${NC}"
sudo apt update && sudo apt upgrade -y

# 2. Установка Node.js
echo -e "${GREEN}2. Установка Node.js 18.x...${NC}"
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# 3. Установка PostgreSQL

# 4. Установка PM2
echo -e "${GREEN}4. Установка PM2...${NC}"
sudo npm install -g pm2

# 5. Установка Nginx
echo -e "${GREEN}5. Установка Nginx...${NC}"
sudo apt install -y nginx

# 6. Установка Git
echo -e "${GREEN}6. Установка Git...${NC}"
sudo apt install -y git

# 7. Настройка брандмауэра
echo -e "${GREEN}7. Настройка UFW...${NC}"
sudo ufw allow ssh
sudo ufw allow http
sudo ufw allow https
sudo ufw allow 5000
sudo ufw --force enable

# 8. Настройка PostgreSQL

# 9. Создание директорий
echo -e "${GREEN}9. Создание директорий для проекта...${NC}"
mkdir -p ~/projects
mkdir -p ~/logs

echo -e "${YELLOW}=== Настройка VPS завершена ===${NC}"
echo -e "Следующие шаги:"
echo -e "1. Скопируйте проект на сервер: git clone <ваш-репозиторий> ~/projects/avto-kratiya"
echo -e "2. Настройте .env файл в ~/projects/avto-kratiya/server/.env"
echo -e "3. Запустите деплой: cd ~/projects/avto-kratiya && ./deploy.sh"