const pool = require('../config/database');

/**
 * Проверяет, есть ли у пользователя доступ к контенту
 * @param {number} userId - ID пользователя
 * @returns {Promise<boolean>} - true если есть доступ, false если нет
 */
const checkUserAccess = async (userId) => {
    try {
        const userQuery = `
            SELECT 
                u.unlimited,
                u.id,
                u.id_company,
                ARRAY_AGG(
                    JSON_BUILD_OBJECT(
                        'id', p.id,
                        'name', p.name,
                        'ru_name', p.ru_name
                    )
                ) as positions
            FROM users u
            LEFT JOIN users_positions up ON u.id = up.id_user
            LEFT JOIN positions p ON up.id_position = p.id
            WHERE u.id = $1
            GROUP BY u.id, u.id_company, u.unlimited
        `;

        const userResult = await pool.query(userQuery, [userId]);
        const user = userResult.rows[0];

        // Фильтруем null значения из массива должностей
        const userPositions = user.positions ? user.positions.filter(p => p.id !== null) : [];
        
        // Проверяем, есть ли у пользователя должность с id = 1 или 6 (LPR)
        const hasLprPosition = userPositions.some(pos => pos.id === 1 || pos.id === 6);
        
        let platformId = user.id; // По умолчанию используем свой id
        
        // Если у пользователя нет должности LPR (id_position = 1)
        if (!hasLprPosition) {
            // Ищем в таблице users пользователя с такой же id_company, у которого есть должность LPR
            const lprUserQuery = `
                SELECT u.id
                FROM users u
                INNER JOIN users_positions up ON u.id = up.id_user
                WHERE u.id_company = $1 AND up.id_position IN (1, 6)
                LIMIT 1
            `;
            
            const lprUserResult = await pool.query(lprUserQuery, [user.id_company]);
            
            if (lprUserResult.rows.length > 0) {
                platformId = lprUserResult.rows[0].id;
            }
        }

        if (!user) {
            return false;
        }

        // Если unlimited = true, доступ есть
        if (user.unlimited === true) {
            return true;
        }

        // Проверяем подписку через внешний API
        try {
            const apiKey = 'E6U0CWeYZwBt9c5Cgli3xD3OATfGFMh6y8ZpDByN';
            const response = await fetch(`https://api.club-avtokratiya.ru/w/users?platform_id=${platformId}`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'api-key': apiKey
                }
            });

            if (response.ok) {
                const userData = await response.json();
                if (userData && userData.subscription_data && userData.subscription_data.end_date) {
                    const endDate = new Date(userData.subscription_data.end_date);
                    const currentDate = new Date();
                    return endDate >= currentDate;
                }
            }
        } catch (apiError) {
            console.error('Ошибка получения данных подписки из API:', apiError);
        }

        return false;
    } catch (error) {
        console.error('Ошибка проверки доступа пользователя:', error);
        return false;
    }
};

module.exports = {
    checkUserAccess
};