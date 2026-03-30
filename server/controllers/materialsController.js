const pool = require('../config/database');

const getMaterials = async (req, res) => {
    try {
        const { category } = req.query;
        
        let query = `
            SELECT id, name, description, date
            FROM avtokratiya_materials
        `;
        
        let queryParams = [];
        
        // Если категория передана, добавляем условие
        if (category) {
            query += ` WHERE id_category = $1`;
            queryParams.push(category);
        }
        
        // Сортировка по дате
        query += ` ORDER BY date DESC`;
        
        const result = await pool.query(query, queryParams);

        res.json({
            success: true,
            materials: result.rows
        });

    } catch (error) {
        console.error('Ошибка получения материалов:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера при получении материалов'
        });
    }
};

const getMaterialById = async (req, res) => {
    const { materialId } = req.params;
    
    try {
        const query = `
            SELECT 
                id,
                name,
                description,
                full_description,
                date,
                link_video,
                id_category
            FROM avtokratiya_materials
            WHERE id = $1
        `;
        
        const result = await pool.query(query, [materialId]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Материал не найден'
            });
        }

        const filesQuery = `
            SELECT 
                id,
                id_material,
                name,
                link
            FROM additional_materials_materials
            WHERE id_material = $1
            ORDER BY id
        `;

        const filesResult = await pool.query(filesQuery, [materialId]);
        const files = filesResult.rows;
        
        res.json({
            success: true,
            material: result.rows[0],
            files: files
        });
        
    } catch (error) {
        console.error('Ошибка получения материала:', error);
        res.status(500).json({
            success: false,
            message: 'Ошибка сервера при получении материала'
        });
    }
};

module.exports = {
    getMaterials,
    getMaterialById,
};