const pool = require('../config/database');
const { PutObjectCommand, DeleteObjectCommand } = require('@aws-sdk/client-s3');
const { s3, BUCKET } = require('../config/s3');

const BANNER_IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg'];

const normalizePositionIds = (value) => {
    if (!Array.isArray(value)) return [];
    return value
        .map((id) => Number(id))
        .filter((id) => Number.isInteger(id) && id > 0);
};

const deleteBannerImages = async (bannerId) => {
    for (const ext of BANNER_IMAGE_EXTENSIONS) {
        const key = `banners/${bannerId}${ext}`;

        try {
            await s3.send(new DeleteObjectCommand({
                Bucket: BUCKET,
                Key: key,
            }));
        } catch (s3Error) {
            if (s3Error.name !== 'NoSuchKey') {
                console.error(`Ошибка S3 при удалении ${key}:`, s3Error);
            }
        }
    }
};

const uploadBannerImage = async (bannerId, image) => {
    await deleteBannerImages(bannerId);

    const key = `banners/${bannerId}.png`;

    await s3.send(new PutObjectCommand({
        Bucket: BUCKET,
        Key: key,
        Body: image.buffer,
        ContentType: image.mimetype || 'image/png',
        ACL: 'public-read',
    }));
};

const getBanners = async (req, res) => {
    try {
        const { id } = req.query;

        if (id) {
            const bannerResult = await pool.query(
                `SELECT id, name, screen
                FROM banners
                WHERE id = $1`,
                [id]
            );

            if (bannerResult.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Баннер не найден',
                });
            }

            const positionsResult = await pool.query(
                `SELECT bp.id_position
                FROM banners_positions bp
                WHERE bp.id_banner = $1
                ORDER BY bp.id_position`,
                [id]
            );

            return res.json({
                success: true,
                requests: {
                    ...bannerResult.rows[0],
                    position_ids: positionsResult.rows.map((p) => p.id_position),
                },
            });
        }

        const result = await pool.query(
            `SELECT b.id, b.name, b.screen,
                COALESCE(
                    ARRAY_AGG(DISTINCT p.ru_name) FILTER (WHERE p.id IS NOT NULL),
                    ARRAY[]::text[]
                ) AS positions
            FROM banners b
            LEFT JOIN banners_positions bp ON bp.id_banner = b.id
            LEFT JOIN positions p ON p.id = bp.id_position
            GROUP BY b.id, b.name, b.screen
            ORDER BY b.id DESC`
        );

        res.json({
            success: true,
            requests: result.rows,
        });
    } catch (error) {
        console.error('Ошибка при получении баннеров:', error);

        res.status(500).json({
            success: false,
            requests: [],
        });
    }
};

const addBanner = async (req, res) => {
    try {
        const { name, screen, positions } = req.body;
        const image = req.file;

        if (!name || !screen || !image) {
            return res.status(400).json({
                success: false,
                message: 'Заполните все обязательные поля',
            });
        }

        if (!['pc', 'phone'].includes(String(screen))) {
            return res.status(400).json({
                success: false,
                message: 'Некорректный тип экрана',
            });
        }

        let positionIds = [];
        try {
            positionIds = normalizePositionIds(positions ? JSON.parse(positions) : []);
        } catch (e) {
            return res.status(400).json({
                success: false,
                message: 'Неверный формат должностей',
            });
        }

        await pool.query('BEGIN');

        const result = await pool.query(
            `INSERT INTO banners (name, screen)
            VALUES ($1, $2)
            RETURNING id, name, screen`,
            [String(name).trim(), String(screen)]
        );

        const banner = result.rows[0];

        if (positionIds.length > 0) {
            const values = positionIds.map((posId) => `(${banner.id}, ${posId})`).join(',');
            await pool.query(`INSERT INTO banners_positions (id_banner, id_position) VALUES ${values}`);
        }

        await uploadBannerImage(banner.id, image);
        await pool.query('COMMIT');

        res.status(201).json({
            success: true,
            message: 'Баннер успешно добавлен',
            banner,
        });
    } catch (error) {
        await pool.query('ROLLBACK').catch(() => {});
        console.error('Ошибка при добавлении баннера:', error);

        res.status(500).json({
            success: false,
            message: 'Внутренняя ошибка сервера',
        });
    }
};

const editBanner = async (req, res) => {
    try {
        const { id, name, screen, positions } = req.body;
        const image = req.file;
        const bannerId = Number(id);

        if (!bannerId || !name || !screen) {
            return res.status(400).json({
                success: false,
                message: 'Заполните все обязательные поля',
            });
        }

        if (!['pc', 'phone'].includes(String(screen))) {
            return res.status(400).json({
                success: false,
                message: 'Некорректный тип экрана',
            });
        }

        let positionIds = [];
        try {
            positionIds = normalizePositionIds(positions ? JSON.parse(positions) : []);
        } catch (e) {
            return res.status(400).json({
                success: false,
                message: 'Неверный формат должностей',
            });
        }

        const existing = await pool.query('SELECT id FROM banners WHERE id = $1', [bannerId]);
        if (existing.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Баннер не найден',
            });
        }

        await pool.query('BEGIN');

        await pool.query(
            `UPDATE banners
            SET name = $1, screen = $2
            WHERE id = $3`,
            [String(name).trim(), String(screen), bannerId]
        );

        await pool.query('DELETE FROM banners_positions WHERE id_banner = $1', [bannerId]);

        if (positionIds.length > 0) {
            const values = positionIds.map((posId) => `(${bannerId}, ${posId})`).join(',');
            await pool.query(`INSERT INTO banners_positions (id_banner, id_position) VALUES ${values}`);
        }

        if (image) {
            await uploadBannerImage(bannerId, image);
        }

        await pool.query('COMMIT');

        res.json({
            success: true,
            message: 'Баннер успешно обновлён',
        });
    } catch (error) {
        await pool.query('ROLLBACK').catch(() => {});
        console.error('Ошибка при редактировании баннера:', error);

        res.status(500).json({
            success: false,
            message: 'Внутренняя ошибка сервера',
        });
    }
};

const deleteBanner = async (req, res) => {
    try {
        const { id } = req.body;
        const bannerId = Number(id);

        if (!bannerId) {
            return res.status(400).json({
                success: false,
                message: 'ID баннера не указан',
            });
        }

        const existing = await pool.query('SELECT id FROM banners WHERE id = $1', [bannerId]);
        if (existing.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Баннер не найден',
            });
        }

        await pool.query('BEGIN');
        await pool.query('DELETE FROM banners_positions WHERE id_banner = $1', [bannerId]);
        await pool.query('DELETE FROM banners WHERE id = $1', [bannerId]);
        await deleteBannerImages(bannerId);
        await pool.query('COMMIT');

        res.json({
            success: true,
            message: 'Баннер успешно удалён',
        });
    } catch (error) {
        await pool.query('ROLLBACK').catch(() => {});
        console.error('Ошибка при удалении баннера:', error);

        res.status(500).json({
            success: false,
            message: 'Внутренняя ошибка сервера',
        });
    }
};

module.exports = {
    getBanners,
    addBanner,
    editBanner,
    deleteBanner,
};
