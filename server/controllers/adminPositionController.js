const pool = require('../config/database');

const getPositions = async (req, res) => {
    try {
        const { id } = req.query;

        if (id) {
            const result = await pool.query(`SELECT * FROM positions WHERE id = $1`, [id]);
            
            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Должность не найдена'
                });
            }
            
            res.json({
                success: true,
                requests: result.rows[0]
            });
        } else {
            const result = await pool.query(`SELECT * FROM positions ORDER BY id`);
            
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

const addPosition = async (req, res) => {
    try {
        const { ruName, name, descr } = req.body;

        if (!ruName || !name) {
            return res.status(400).json({
                success: false,
                message: 'Поля не были заполнены'
            });
        }

        const checkExisting = await pool.query(
            'SELECT id FROM positions WHERE name = $1',
            [name]
        );

        if (checkExisting.rows.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Должность с таким системным именем уже существует'
            });
        }

        const result = await pool.query(
            `INSERT INTO positions (ru_name, name, description_courses) 
            VALUES ($1, $2, $3) 
            RETURNING id, ru_name, name, description_courses`,
            [ruName, name, descr || null]
        );

        res.status(201).json({
            success: true,
            message: 'Должность успешно добавлена',
            position: result.rows[0]
        });

    } catch (error) {
        console.error('Ошибка при добавлении должности:', error);

        res.status(500).json({
            success: false,
            message: 'Внутренняя ошибка сервера'
        });
    }
};

const editPosition = async (req, res) => {
    try {
        const { ruName, name, descr, positionId } = req.body;

        if (!ruName || !name) {
            return res.status(400).json({
                success: false,
                message: 'Поля не были заполнены'
            });
        }

        const checkExisting = await pool.query(
            'SELECT id FROM positions WHERE name = $1 AND id != $2',
            [name, positionId]
        );

        if (checkExisting.rows.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Должность с таким системным именем уже существует'
            });
        }

        const result = await pool.query(
            `UPDATE positions 
            SET ru_name = $1, name = $2, description_courses = $3 
            WHERE id = $4
            RETURNING id, ru_name, name, description_courses`,
            [ruName, name, descr || null, positionId]
        );

        res.status(201).json({
            success: true,
            message: 'Должность успешно отредактирована',
            position: result.rows[0]
        });

    } catch (error) {
        console.error('Ошибка при редактировании должности:', error);

        res.status(500).json({
            success: false,
            message: 'Внутренняя ошибка сервера'
        });
    }
};

const deletePosition = async (req, res) => {
    const {id} = req.body;

    try {
        const result = await pool.query(`DELETE FROM positions WHERE id = $1`, [id]);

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
    getPositions, 
    addPosition,
    editPosition,
    deletePosition,
};