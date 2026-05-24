const pool = require('../config/database');

const getMaterials = async (req, res) => {
    try {
        const result = await pool.query(`SELECT * FROM avtokratiya_materials`);
        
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
    getMaterials,
};
