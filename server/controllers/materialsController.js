const pool = require('../config/database');
const { checkUserAccess } = require('../utils/accessCheck');

const getMaterials = async (req, res) => {
    try {
        const userId = req.user.id;
        const { category, page = 1, limit = 10 } = req.query;
        const offset = (parseInt(page) - 1) * parseInt(limit);
        
        // Проверяем доступ
        const hasAccess = await checkUserAccess(userId);
        
        // Получаем общее количество материалов для категории
        let countQuery = `
            SELECT COUNT(*) as total
            FROM avtokratiya_materials
            WHERE 1=1
        `;
        let countParams = [];
        let countParamCounter = 1;
        
        if (category) {
            countQuery += ` AND id_category = $${countParamCounter}`;
            countParams.push(category);
            countParamCounter++;
        }
        
        const countResult = await pool.query(countQuery, countParams);
        const totalCount = parseInt(countResult.rows[0]?.total) || 0;
        
        let query = `
            SELECT 
                am.id, 
                am.name, 
                am.description, 
                am.date,
                COALESCE(
                    (
                        SELECT ARRAY_AGG(h.name ORDER BY h.number)
                        FROM avtokratiya_materials_hashtags amh
                        JOIN hashtags h ON amh.id_hashtag = h.id
                        WHERE amh.id_material = am.id
                    ),
                    '{}'
                ) as hashtags
            FROM avtokratiya_materials am
            WHERE 1=1
        `;
        
        let queryParams = [];
        let paramCounter = 1;
        
        if (category) {
            query += ` AND id_category = $${paramCounter}`;
            queryParams.push(category);
            paramCounter++;
        }
        
        // Определяем порядок сортировки
        const sortOrder = hasAccess ? 'DESC' : 'ASC';
        
        query += ` ORDER BY date ${sortOrder} LIMIT $${paramCounter} OFFSET $${paramCounter + 1}`;
        queryParams.push(parseInt(limit), offset);
        
        const result = await pool.query(query, queryParams);
        
        // Добавляем флаг disabled для материалов (если нет доступа)
        let materialsWithDisabled = result.rows;
        
        if (!hasAccess) {
            // Вычисляем глобальный индекс первого элемента на текущей странице
            const globalStartIndex = offset;
            
            materialsWithDisabled = result.rows.map((material, index) => {
                const globalIndex = globalStartIndex + index;
                // Только первый элемент в общем списке (глобальный индекс = 0) доступен
                const isFirstGlobal = globalIndex === 0;
                
                return {
                    ...material,
                    disabled: !isFirstGlobal // true для всех, кроме самого первого материала
                };
            });
        } else {
            materialsWithDisabled = result.rows.map(material => ({
                ...material,
                disabled: false
            }));
        }
        
        const totalPages = Math.ceil(totalCount / parseInt(limit));

        res.json({
            success: true,
            materials: materialsWithDisabled,
            has_access: hasAccess,
            pagination: {
                currentPage: parseInt(page),
                totalPages: totalPages,
                totalItems: totalCount,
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
    const userId = req.user.id;

    try {
        const hasAccess = await checkUserAccess(userId);

        const query = `
            SELECT 
                m1.id,
                m1.name,
                m1.description,
                m1.full_description,
                m1.date,
                m1.link_video,
                m1.id_category,
                (
                    SELECT COUNT(*) 
                    FROM avtokratiya_materials m2 
                    WHERE m2.id_category = m1.id_category
                    AND m2.date < m1.date
                ) + 1 as position_in_category
            FROM avtokratiya_materials m1
            WHERE m1.id = $1
        `;
        
        const result = await pool.query(query, [materialId]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Материал не найден'
            });
        }

        const materialInfo = result.rows[0];

        const positionInCategory = parseInt(materialInfo.position_in_category, 10);
        isFirstMaterial = positionInCategory === 1;
        
        // Если нет доступа и это не первый материал в категории - запрещаем
        if (!hasAccess && !isFirstMaterial) {
            return res.status(403).json({
                success: false,
                message: 'Доступ ограничен. Оформите подписку для просмотра этого материала.',
                need_subscription: true,
                is_first_material: false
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