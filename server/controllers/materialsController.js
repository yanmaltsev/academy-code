const pool = require('../config/database');

const getMaterials = async (req, res) => {
    try {
        const { category, page = 1, limit = 10 } = req.query;
        const offset = (parseInt(page) - 1) * parseInt(limit);
        
        let query = `
            SELECT 
                id, 
                name, 
                description, 
                date,
                COUNT(*) OVER() as total_count
            FROM avtokratiya_materials
            WHERE 1=1
        `;
        
        let queryParams = [];
        let paramCounter = 1;
        
        // Если категория передана, добавляем условие
        if (category) {
            query += ` AND id_category = $${paramCounter}`;
            queryParams.push(category);
            paramCounter++;
        }
        
        // Сортировка по дате и пагинация
        query += ` ORDER BY date DESC LIMIT $${paramCounter} OFFSET $${paramCounter + 1}`;
        queryParams.push(parseInt(limit), offset);
        
        const result = await pool.query(query, queryParams);
        
        const totalCount = result.rows[0]?.total_count || 0;
        const totalPages = Math.ceil(totalCount / parseInt(limit));

        res.json({
            success: true,
            materials: result.rows,
            pagination: {
                currentPage: parseInt(page),
                totalPages: totalPages,
                totalItems: parseInt(totalCount),
                itemsPerPage: parseInt(limit),
                hasNextPage: parseInt(page) < totalPages,
                hasPrevPage: parseInt(page) > 1
            }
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