import express from 'express';
import * as academySportController from '../controllers/academySport.controller.js';

const router = express.Router();

// Link/unlink operations
router.post('/academies/:academyId/sports/:sportId', academySportController.linkSport);
router.delete('/academies/:academyId/sports/:sportId', academySportController.unlinkSport);
router.delete('/academies/:academyId/sports/:sportId/hard', academySportController.hardDeleteLink);

// Get operations
router.get('/academies/:academyId/sports', academySportController.getSportsByAcademy);
router.get('/academies/:academyId/sports/:sportId/check', academySportController.checkLink);

// Get all links summary
router.get('/links', academySportController.getAllLinks);

export default router;