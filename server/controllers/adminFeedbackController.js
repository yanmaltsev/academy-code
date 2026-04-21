const pool = require('../config/database');

// Функция получения обратной связи
const getFeedback = async (req, res) => {
    try {
        const { type, status, archive } = req.query;

        let whereClause = 'WHERE 1=1';
        let params = [];

        if (type && type !== 'all') {
            const typeValue = type === 'regular' ? 1 : 2;
            whereClause += ` AND f.type = $${params.length + 1}`;
            params.push(typeValue);
        }

        if (status && status !== 'all') {
            whereClause += ` AND f.status = $${params.length + 1}`;
            params.push(status);
        }

        if (archive) {
            whereClause += ` AND f.archived = $${params.length + 1}`;
            params.push(archive);
        }

        const result = await pool.query(
            `SELECT f.*, u.name, u.surname
            FROM feedback f
            LEFT JOIN users u ON f.id_user = u.id
            ${whereClause}
            ORDER BY f.id DESC`,
            params
        );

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

const changeFeedbackStatus = async (req, res) => {
    try {
        const { id, status } = req.query;

        if (id && status) {
            const result = await pool.query(
                `UPDATE feedback SET
                status = $1 WHERE id = $2`,
                [status, id]
            );

            res.status(201).json({
                success: true,
                message: 'Статус успешно изменен',
            });
        } else {            
            res.json({
                success: false,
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

const putFeedbackToArchive = async (req, res) => {
    try {
        const { feedbackCheckbox } = req.body;

        if (feedbackCheckbox.length > 0) {
            const result = await pool.query(
                `UPDATE feedback 
                SET archived = TRUE 
                WHERE id = ANY($1::int[])`,
                [feedbackCheckbox]
            );

            res.status(201).json({
                success: true,
                message: 'Заявки положены в архив',
            });
        } else {            
            res.json({
                success: false,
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

const removeFeedbackFromArchive = async (req, res) => {
    try {
        const { feedbackCheckbox } = req.body;

        if (feedbackCheckbox.length > 0) {
            const result = await pool.query(
                `UPDATE feedback 
                SET archived = FALSE 
                WHERE id = ANY($1::int[])`,
                [feedbackCheckbox]
            );

            res.status(201).json({
                success: true,
                message: 'Заявки убраны из архива',
            });
        } else {            
            res.json({
                success: false,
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

module.exports = { 
    getFeedback,
    changeFeedbackStatus,
    putFeedbackToArchive,
    removeFeedbackFromArchive,
};