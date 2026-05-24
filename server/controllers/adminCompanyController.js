const pool = require('../config/database');

const getCompanies = async (req, res) => {
    try {
        const { search } = req.query;
        let whereClause = '';
        let queryParams = [];

        if (search) {
            whereClause = 'WHERE c.name ILIKE $1';
            queryParams.push(`%${search.trim()}%`);
        }
        const result = await pool.query(`
            SELECT 
                c.name, 
                c.id,
                (
                    SELECT STRING_AGG(u.name || ' ' || u.surname, ', ')
                    FROM users u
                    INNER JOIN users_positions up ON u.id = up.id_user
                    WHERE u.id_company = c.id AND up.id_position = 1
                ) AS owners,
                (
                    SELECT COUNT(*) 
                    FROM users u 
                    WHERE u.id_company = c.id
                ) AS total_employees
            FROM company c
            ${whereClause}
            ORDER BY c.id ASC;`, queryParams);

        res.json({
            success: true,
            requests: result.rows
        }); 
    } catch (error) {
        console.log(error);

        res.status(500).json({
            success: false,
            requests: []
        }); 
    }
};

const addCompany = async (req, res) => {
    try {
        const { name } = req.body;

        if (!name || !String(name).trim()) {
            return res.status(400).json({
                success: false,
                message: 'Название компании обязательно',
            });
        }

        const trimmedName = String(name).trim();

        const existing = await pool.query('SELECT id FROM company WHERE name = $1', [trimmedName]);

        if (existing.rows.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Компания с таким названием уже существует',
            });
        }

        const result = await pool.query(
            'INSERT INTO company (name) VALUES ($1) RETURNING id, name',
            [trimmedName]
        );

        res.status(201).json({
            success: true,
            message: 'Компания успешно создана',
            company: result.rows[0],
        });
    } catch (error) {
        console.error('Ошибка при создании компании:', error);

        res.status(500).json({
            success: false,
            message: 'Внутренняя ошибка сервера',
        });
    }
};

const getEmployees = async (req, res) => {
    try {
        const { companyId } = req.query;

        const result = await pool.query(`SELECT * FROM users WHERE id_company = $1`, [companyId]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Сотрудников не найдено'
            });
        }
        
        res.json({
            success: true,
            requests: result.rows
        });
    } catch (error) {
        console.log(error);

        res.status(500).json({
            success: false,
            requests: []
        }); 
    }
};

module.exports = {
    getCompanies,
    addCompany,
    getEmployees,
};
