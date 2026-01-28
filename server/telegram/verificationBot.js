const TelegramBot = require('node-telegram-bot-api');
const pool = require('../config/database');

// Функция для экранирования HTML
function escapeHtml(text) {
    if (!text) return '';
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

class TelegramVerificationBot {
    constructor(token) {
        this.bot = new TelegramBot(token, { polling: true });
        this.userChatIds = new Map();
        this.setupHandlers();
        console.log('✅ Telegram бот для верификации запущен');
    }

    setupHandlers() {
        // Обработчик команды /start
        this.bot.onText(/\/start/, async (msg) => {
            const chatId = msg.chat.id;
            const username = msg.from.username;
            
            if (username) {
                let result = await pool.query(
                    'SELECT * FROM telegram_chats WHERE LOWER(tg) = LOWER($1)',
                    [username]
                );

                if (result.rows.length > 0) {
                    await pool.query(
                        'UPDATE telegram_chats SET chat_id = $1 WHERE LOWER(tg) = LOWER($2)',
                        [chatId, username]
                    );
                } else {
                    await pool.query(
                        'INSERT INTO telegram_chats (tg, chat_id) VALUES ($1, $2)',
                        [username, chatId]
                    );
                }

                result = await pool.query(
                    'SELECT login FROM users WHERE LOWER(tg) = LOWER($1)',
                    [username]
                );

                if (result.rows.length > 0) {
                    const user = result.rows[0];
                    console.log(`✅ Chat_id сохранен для @${username}: ${chatId}, пользователь: ${user.login}`);
                    
                    await this.bot.sendMessage(chatId, 
                        `☑️ Регистрация успешна!\n\n` +
                        `Теперь вы сможете получать коды подтверждения.`,
                        { parse_mode: 'HTML' }
                    );
                } else {
                    console.log(`❌ Пользователь с username @${username} не найден в базе данных`);

                    await this.bot.sendMessage(chatId,
                        `⚠️ Пользователь @${username} не найден.\n\n` +
                        `Укажите ваш Telegram в профиле на сайте, затем нажмите /start`,
                        { parse_mode: 'HTML' }
                    );
                }
            }
        });
    }

    // Отправить код подтверждения
    async sendVerificationCode(tgUsername, chatId, code, userLogin) {
        try {
            if (!tgUsername) {
                console.log('⚠️ Telegram username не указан');
                return false;
            }
            
            if (!chatId) {
                console.log(`❌ Не найден chat_id для пользователя ${tgUsername}. Пользователь должен сначала написать боту.`);
                return false;
            }

            // Экранируем все динамические данные
            const escapedUserLogin = escapeHtml(userLogin);
            const escapedCode = escapeHtml(code.toString());

            const message = `🔐 <b>Код подтверждения смены пароля</b>\n\n` +
                          `Вы запросили смену пароля для аккаунта <code>${escapedUserLogin}</code>\n\n` +
                          `<b>Код подтверждения:</b> <code>${escapedCode}</code>\n\n` +
                          `<b>Инструкция:</b>\n` +
                          `1. Введите этот код на сайте\n` +
                          `2. Нажмите "Подтвердить"\n` +
                          `3. Ваш пароль будет изменен\n` +
                          `<i>Срок действия: 10 минут ⏳</i>\n\n` +
                          `⚠️ <b>ВНИМАНИЕ:</b>\n` +
                          `• Никому не сообщайте этот код\n` +
                          `• Если вы не запрашивали смену пароля, обратитесь в техподдержку @help_academy`;

            await this.bot.sendMessage(chatId, message, { parse_mode: 'HTML' });
            
            console.log(`✅ Код ${code} отправлен пользователю ${tgUsername} (chat_id: ${chatId})`);
            return true;
            
        } catch (error) {
            console.error(`❌ Ошибка отправки кода ${tgUsername}:`, error.message);
            return false;
        }
    }

    // Отправить уведомление об успешной смене пароля
    async sendPasswordChangedNotification(tgChatId, userLogin) {
        try {
            if (!tgChatId) return false;

            const now = new Date().toLocaleString('ru-RU');
            
            // Экранируем данные
            const escapedUserLogin = escapeHtml(userLogin);
            const escapedNow = escapeHtml(now);

            const message = `☑️ <b>Пароль успешно изменен</b>\n\n` +
                          `<b>Аккаунт:</b> <code>${escapedUserLogin}</code>\n` +
                          `<b>Время:</b> <code>${escapedNow}</code>\n\n` +
                          `Если у вас возникли проблемы с доступом, свяжитесь с техподдержкой @help_academy`;

            await this.bot.sendMessage(tgChatId, message, { parse_mode: 'HTML' });
            
            return true;
            
        } catch (error) {
            console.error(`❌ Ошибка отправки уведомления`, error.message);
            return false;
        }
    }
}

module.exports = TelegramVerificationBot;