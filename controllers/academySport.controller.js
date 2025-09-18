import pool from '../config/db.js';

// LINK - Add sport to academy
export const linkSport = async (req, res) => {
    try {
        const { academyId, sportId } = req.params;
        
        // Check if academy exists and is active
        const [academy] = await pool.execute(
            'SELECT * FROM academies WHERE id = ? AND is_active = true',
            [academyId]
        );
        
        if (academy.length === 0) {
            return res.status(404).json({ error: 'Active academy not found' });
        }
        
        // Check if sport exists
        const [sport] = await pool.execute(
            'SELECT * FROM sports WHERE id = ?',
            [sportId]
        );
        
        if (sport.length === 0) {
            return res.status(404).json({ error: 'Sport not found' });
        }
        
        // Check if link already exists
        const [existingLink] = await pool.execute(
            'SELECT * FROM academy_sports WHERE academy_id = ? AND sport_id = ?',
            [academyId, sportId]
        );
        
        if (existingLink.length > 0) {
            // If link exists but is inactive, reactivate it
            if (!existingLink[0].is_active) {
                await pool.execute(
                    'UPDATE academy_sports SET is_active = true WHERE academy_id = ? AND sport_id = ?',
                    [academyId, sportId]
                );
                
                return res.json({
                    message: 'Sport re-linked to academy successfully',
                    academy: academy[0].name,
                    sport: sport[0].name
                });
            }
            
            return res.status(409).json({ error: 'Sport is already linked to this academy' });
        }
        
        // Create new link
        const [result] = await pool.execute(
            'INSERT INTO academy_sports (academy_id, sport_id) VALUES (?, ?)',
            [academyId, sportId]
        );
        
        res.status(201).json({
            message: 'Sport linked to academy successfully',
            linkId: result.insertId,
            academy: academy[0].name,
            sport: sport[0].name
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// UNLINK - Remove sport from academy (soft delete)
export const unlinkSport = async (req, res) => {
    try {
        const { academyId, sportId } = req.params;
        
        // Check if link exists and is active
        const [existingLink] = await pool.execute(
            'SELECT * FROM academy_sports WHERE academy_id = ? AND sport_id = ? AND is_active = true',
            [academyId, sportId]
        );
        
        if (existingLink.length === 0) {
            return res.status(404).json({ error: 'Active link not found' });
        }
        
        // Soft delete - set is_active to false
        await pool.execute(
            'UPDATE academy_sports SET is_active = false WHERE academy_id = ? AND sport_id = ?',
            [academyId, sportId]
        );
        
        res.json({
            message: 'Sport unlinked from academy successfully'
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// GET - All sports for an academy
export const getSportsByAcademy = async (req, res) => {
    try {
        const { academyId } = req.params;
        const { include_inactive } = req.query;
        
        // Check if academy exists
        const [academy] = await pool.execute(
            'SELECT * FROM academies WHERE id = ?',
            [academyId]
        );
        
        if (academy.length === 0) {
            return res.status(404).json({ error: 'Academy not found' });
        }
        
        // Get sports for academy
        let query = `
            SELECT s.*, asp.is_active as link_active, asp.created_at as linked_at 
            FROM sports s
            INNER JOIN academy_sports asp ON s.id = asp.sport_id
            WHERE asp.academy_id = ?
        `;
        
        // By default, only show active links
        if (!include_inactive || include_inactive !== 'true') {
            query += ' AND asp.is_active = true';
        }
        
        query += ' ORDER BY s.name';
        
        const [sports] = await pool.execute(query, [academyId]);
        
        res.json({
            academy: academy[0],
            count: sports.length,
            sports
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// GET - Check if specific sport is linked to academy
export const checkLink = async (req, res) => {
    try {
        const { academyId, sportId } = req.params;
        
        const [link] = await pool.execute(
            'SELECT * FROM academy_sports WHERE academy_id = ? AND sport_id = ?',
            [academyId, sportId]
        );
        
        if (link.length === 0) {
            return res.json({
                linked: false,
                message: 'Sport is not linked to this academy'
            });
        }
        
        res.json({
            linked: true,
            active: link[0].is_active,
            linkedAt: link[0].created_at,
            data: link[0]
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// HARD DELETE - Permanently remove link (use with caution)
export const hardDeleteLink = async (req, res) => {
    try {
        const { academyId, sportId } = req.params;
        
        // Check if link exists
        const [existingLink] = await pool.execute(
            'SELECT * FROM academy_sports WHERE academy_id = ? AND sport_id = ?',
            [academyId, sportId]
        );
        
        if (existingLink.length === 0) {
            return res.status(404).json({ error: 'Link not found' });
        }
        
        // Hard delete
        await pool.execute(
            'DELETE FROM academy_sports WHERE academy_id = ? AND sport_id = ?',
            [academyId, sportId]
        );
        
        res.json({
            message: 'Link permanently deleted'
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// GET - Summary of all academy-sport links
export const getAllLinks = async (req, res) => {
    try {
        const { active_only } = req.query;
        
        let query = `
            SELECT 
                asp.id,
                asp.academy_id,
                a.name as academy_name,
                asp.sport_id,
                s.name as sport_name,
                asp.is_active,
                asp.created_at
            FROM academy_sports asp
            INNER JOIN academies a ON asp.academy_id = a.id
            INNER JOIN sports s ON asp.sport_id = s.id
        `;
        
        if (active_only === 'true') {
            query += ' WHERE asp.is_active = true AND a.is_active = true';
        }
        
        query += ' ORDER BY a.name, s.name';
        
        const [links] = await pool.execute(query);
        
        res.json({
            count: links.length,
            links
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};