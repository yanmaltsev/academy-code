const pool = require('../config/database');

const getCarBusinessTypes = async (req, res) => {
    try {
        const { id } = req.query;

        if (id) {
            const result = await pool.query(`SELECT * FROM types_business WHERE id = $1`, [id]);
            
            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Хэштег не найден'
                });
            }
            
            res.json({
                success: true,
                requests: result.rows[0]
            });
        } else {
            const result = await pool.query(`SELECT * FROM types_business ORDER BY id`);
            
            res.json({
                success: true,
                requests: result.rows
            });
        }
    } catch (error) {
        console.log(error);

        res.status(500).json({
            success: false,
            requests: []
        }); 
    }
};

const addBusinessType = async (req, res) => {
    try {
        const { name } = req.body;

        if (!name) {
            return res.status(400).json({
                success: false,
                message: 'Поле не было заполнено'
            });
        }

        const checkExisting = await pool.query(
            'SELECT id FROM types_business WHERE name = $1',
            [name]
        );

        if (checkExisting.rows.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Тип бизнеса с таким названием уже существует'
            });
        }

        const result = await pool.query(
            `INSERT INTO types_business (name) 
            VALUES ($1) 
            RETURNING id, name`,
            [name]
        );

        res.status(201).json({
            success: true,
            message: 'Тип бизнеса успешно добавлен',
            position: result.rows[0]
        });

    } catch (error) {
        console.error('Ошибка при добавлении типа бизнеса:', error);

        res.status(500).json({
            success: false,
            message: 'Внутренняя ошибка сервера'
        });
    }
};

const editBusinessType = async (req, res) => {
    try {
        const { name, businessTypeId } = req.body;

        if (!name) {
            return res.status(400).json({
                success: false,
                message: 'Поля не были заполнены'
            });
        }

        const checkExisting = await pool.query(
            'SELECT id FROM types_business WHERE name = $1 AND id != $2',
            [name, businessTypeId]
        );

        if (checkExisting.rows.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Тип бизнеса с таким названием уже существует'
            });
        }

        const result = await pool.query(
            `UPDATE types_business SET
            name = $1 WHERE id = $2
            RETURNING id, name`,
            [name, businessTypeId]
        );

        res.status(201).json({
            success: true,
            message: 'Тип бизнеса успешно отредактирован',
            businessType: result.rows[0]
        });

    } catch (error) {
        console.error('Ошибка при редактировании типа бизнеса:', error);

        res.status(500).json({
            success: false,
            message: 'Внутренняя ошибка сервера'
        });
    }
};

const deleteBusinessType = async (req, res) => {
    const {id} = req.body;

    try {
        const result = await pool.query(`DELETE FROM types_business WHERE id = $1`, [id]);

        res.json({
            success: true,
        }); 
    } catch (error) {
        console.log(error);

        res.status(500).json({
            success: false,
        }); 
    }
};

module.exports = { 
    getCarBusinessTypes,
    addBusinessType,
    editBusinessType,
    deleteBusinessType,
};