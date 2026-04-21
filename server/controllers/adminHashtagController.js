const pool = require('../config/database');

const getHashtags = async (req, res) => {
    try {
        const { id } = req.query;

        if (id) {
            const result = await pool.query(`SELECT * FROM hashtags WHERE id = $1`, [id]);
            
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
            const result = await pool.query(`SELECT * FROM hashtags ORDER BY id`);
            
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

const addHashtag = async (req, res) => {
    try {
        const { name } = req.body;

        if (!name) {
            return res.status(400).json({
                success: false,
                message: 'Поле не было заполнено'
            });
        }

        const checkExisting = await pool.query(
            'SELECT id FROM hashtags WHERE name = $1',
            [name]
        );

        if (checkExisting.rows.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Хэштег с таким названием уже существует'
            });
        }

        const result = await pool.query(
            `INSERT INTO hashtags (name) 
            VALUES ($1) 
            RETURNING id, name`,
            [name]
        );

        res.status(201).json({
            success: true,
            message: 'Хэштег успешно добавлен',
            hashtag: result.rows[0]
        });

    } catch (error) {
        console.error('Ошибка при добавлении хэштега:', error);

        res.status(500).json({
            success: false,
            message: 'Внутренняя ошибка сервера'
        });
    }
};

const deleteHashtag = async (req, res) => {
    const {id} = req.body;

    try {
        const result = await pool.query(`DELETE FROM hashtags WHERE id = $1`, [id]);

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

const editHashtag = async (req, res) => {
    try {
        const { name, hashtagId } = req.body;

        if (!name) {
            return res.status(400).json({
                success: false,
                message: 'Поля не были заполнены'
            });
        }

        const checkExisting = await pool.query(
            'SELECT id FROM hashtags WHERE name = $1 AND id != $2',
            [name, hashtagId]
        );

        if (checkExisting.rows.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Хэштег с таким названием уже существует'
            });
        }

        const result = await pool.query(
            `UPDATE hashtags SET
            name = $1, updated_at = NOW() WHERE id = $2
            RETURNING id, name`,
            [name, hashtagId]
        );

        res.status(201).json({
            success: true,
            message: 'Хэштег успешно отредактирован',
            hashtag: result.rows[0]
        });

    } catch (error) {
        console.error('Ошибка при редактировании хэштега:', error);

        res.status(500).json({
            success: false,
            message: 'Внутренняя ошибка сервера'
        });
    }
};

module.exports = { 
    getHashtags,
    addHashtag,
    deleteHashtag,
    editHashtag,
};