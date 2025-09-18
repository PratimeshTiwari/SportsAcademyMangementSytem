import express from 'express';
import pool from './config/db.js';

const router = express.Router();

// CREATE - Add new academy
router.post('/', async (req, res) => {
    try {
        const { name, location } = req.body;
        
        if (!name) {
            return res.status(400).json({ error: 'Name is required' });
        }
        
        const [result] = await pool.execute(
            'INSERT INTO academies (name, location) VALUES (?, ?)',
            [name, location || null]
        );
        
        res.status(201).json({ 
            id: result.insertId, 
            name, 
            location,
            message: 'Academy created successfully' 
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// READ - Get all academies (only active by default)
router.get('/', async (req, res) => {
    try {
        const { include_inactive } = req.query;
        
        let query = 'SELECT * FROM academies';
        let params = [];
        
        // By default, only show active academies
        if (!include_inactive || include_inactive !== 'true') {
            query += ' WHERE is_active = true';
        }
        
        query += ' ORDER BY created_at DESC';
        
        const [academies] = await pool.execute(query, params);
        res.json({
            count: academies.length,
            academies
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// READ - Get one academy (only if active)
router.get('/:id', async (req, res) => {
    try {
        const { include_inactive } = req.query;
        
        let query = 'SELECT * FROM academies WHERE id = ?';
        const params = [req.params.id];
        
        // By default, only show active academies
        if (!include_inactive || include_inactive !== 'true') {
            query += ' AND is_active = true';
        }
        
        const [academies] = await pool.execute(query, params);
        
        if (academies.length === 0) {
            return res.status(404).json({ error: 'Academy not found or inactive' });
        }
        
        res.json(academies[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// UPDATE - Update academy (only if active)
router.put('/:id', async (req, res) => {
    try {
        const { name, location, is_active } = req.body;
        const { id } = req.params;
        
        // First check if academy exists and is active
        const [existing] = await pool.execute(
            'SELECT * FROM academies WHERE id = ? AND is_active = true',
            [id]
        );
        
        if (existing.length === 0) {
            // Check if it exists but is inactive
            const [inactiveCheck] = await pool.execute(
                'SELECT * FROM academies WHERE id = ?',
                [id]
            );
            
            if (inactiveCheck.length > 0) {
                return res.status(400).json({ error: 'Cannot update inactive academy' });
            }
            
            return res.status(404).json({ error: 'Academy not found' });
        }
        
        // Update with provided values or keep existing
        const updatedName = name || existing[0].name;
        const updatedLocation = location !== undefined ? location : existing[0].location;
        const updatedIsActive = is_active !== undefined ? is_active : existing[0].is_active;
        
        await pool.execute(
            'UPDATE academies SET name = ?, location = ?, is_active = ? WHERE id = ?',
            [updatedName, updatedLocation, updatedIsActive, id]
        );
        
        res.json({ 
            id: parseInt(id),
            name: updatedName,
            location: updatedLocation,
            is_active: updatedIsActive,
            message: 'Academy updated successfully' 
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// SOFT DELETE - Set is_active to false
router.delete('/:id', async (req, res) => {
    try {
        // Check if academy exists and is active
        const [existing] = await pool.execute(
            'SELECT * FROM academies WHERE id = ? AND is_active = true',
            [req.params.id]
        );
        
        if (existing.length === 0) {
            return res.status(404).json({ error: 'Active academy not found' });
        }
        
        // Soft delete - set is_active to false
        await pool.execute(
            'UPDATE academies SET is_active = false WHERE id = ?',
            [req.params.id]
        );
        
        res.json({ 
            message: 'Academy soft deleted successfully',
            id: parseInt(req.params.id)
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// HARD DELETE - Permanently delete (use with caution)
router.delete('/:id/hard', async (req, res) => {
    try {
        // Check if academy exists
        const [existing] = await pool.execute(
            'SELECT * FROM academies WHERE id = ?',
            [req.params.id]
        );
        
        if (existing.length === 0) {
            return res.status(404).json({ error: 'Academy not found' });
        }
        
        // Check if academy has any linked sports
        const [linkedSports] = await pool.execute(
            'SELECT COUNT(*) as count FROM academy_sports WHERE academy_id = ?',
            [req.params.id]
        );
        
        if (linkedSports[0].count > 0) {
            return res.status(400).json({ 
                error: 'Cannot delete academy with linked sports. Remove sports first or use soft delete.' 
            });
        }
        
        // Hard delete - permanently remove
        const [result] = await pool.execute(
            'DELETE FROM academies WHERE id = ?',
            [req.params.id]
        );
        
        res.json({ 
            message: 'Academy permanently deleted',
            id: parseInt(req.params.id)
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// RESTORE - Reactivate soft deleted academy
router.put('/:id/restore', async (req, res) => {
    try {
        // Check if academy exists and is inactive
        const [existing] = await pool.execute(
            'SELECT * FROM academies WHERE id = ? AND is_active = false',
            [req.params.id]
        );
        
        if (existing.length === 0) {
            return res.status(404).json({ error: 'Inactive academy not found' });
        }
        
        // Restore - set is_active to true
        await pool.execute(
            'UPDATE academies SET is_active = true WHERE id = ?',
            [req.params.id]
        );
        
        res.json({ 
            message: 'Academy restored successfully',
            id: parseInt(req.params.id),
            academy: {...existing[0], is_active: true}
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;