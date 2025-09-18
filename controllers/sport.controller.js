import pool from '../config/db.js';

// CREATE - Add new sport
export const create = async (req, res) => {
    try {
        const { name } = req.body;
        
        if (!name) {
            return res.status(400).json({ error: 'Name is required' });
        }
        
        const [result] = await pool.execute(
            'INSERT INTO sports (name) VALUES (?)',
            [name]
        );
        
        res.status(201).json({ 
            id: result.insertId, 
            name,
            message: 'Sport created successfully' 
        });
    } catch (error) {
        // Handle duplicate sport name
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'Sport with this name already exists' });
        }
        res.status(500).json({ error: error.message });
    }
};

// READ - Get all sports
export const getAll = async (req, res) => {
    try {
        const [sports] = await pool.execute(
            'SELECT * FROM sports ORDER BY name'
        );
        
        res.json({
            count: sports.length,
            sports
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// READ - Get one sport
export const getById = async (req, res) => {
    try {
        const [sports] = await pool.execute(
            'SELECT * FROM sports WHERE id = ?',
            [req.params.id]
        );
        
        if (sports.length === 0) {
            return res.status(404).json({ error: 'Sport not found' });
        }
        
        res.json(sports[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// UPDATE - Update sport
export const update = async (req, res) => {
    try {
        const { name } = req.body;
        const { id } = req.params;
        
        if (!name) {
            return res.status(400).json({ error: 'Name is required' });
        }
        
        // Check if sport exists
        const [existing] = await pool.execute(
            'SELECT * FROM sports WHERE id = ?',
            [id]
        );
        
        if (existing.length === 0) {
            return res.status(404).json({ error: 'Sport not found' });
        }
        
        // Update sport
        await pool.execute(
            'UPDATE sports SET name = ? WHERE id = ?',
            [name, id]
        );
        
        res.json({ 
            id: parseInt(id),
            name,
            message: 'Sport updated successfully' 
        });
    } catch (error) {
        // Handle duplicate sport name
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'Sport with this name already exists' });
        }
        res.status(500).json({ error: error.message });
    }
};

// DELETE - Delete sport
export const deleteSport = async (req, res) => {
    try {
        const { id } = req.params;
        
        // Check if sport exists
        const [existing] = await pool.execute(
            'SELECT * FROM sports WHERE id = ?',
            [id]
        );
        
        if (existing.length === 0) {
            return res.status(404).json({ error: 'Sport not found' });
        }
        
        // Check if sport is linked to any academy
        const [linkedAcademies] = await pool.execute(
            'SELECT COUNT(*) as count FROM academy_sports WHERE sport_id = ?',
            [id]
        );
        
        if (linkedAcademies[0].count > 0) {
            return res.status(400).json({ 
                error: 'Cannot delete sport that is linked to academies. Unlink from all academies first.' 
            });
        }
        
        // Delete sport
        await pool.execute(
            'DELETE FROM sports WHERE id = ?',
            [id]
        );
        
        res.json({ 
            message: 'Sport deleted successfully',
            id: parseInt(id)
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// GET - Get all academies offering this sport
export const getAcademiesBySport = async (req, res) => {
    try {
        const { id } = req.params;
        
        // First check if sport exists
        const [sport] = await pool.execute(
            'SELECT * FROM sports WHERE id = ?',
            [id]
        );
        
        if (sport.length === 0) {
            return res.status(404).json({ error: 'Sport not found' });
        }
        
        // Get academies offering this sport
        const [academies] = await pool.execute(
            `SELECT a.*, asp.created_at as linked_at 
             FROM academies a
             INNER JOIN academy_sports asp ON a.id = asp.academy_id
             WHERE asp.sport_id = ? AND asp.is_active = true AND a.is_active = true
             ORDER BY a.name`,
            [id]
        );
        
        res.json({
            sport: sport[0],
            count: academies.length,
            academies
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};