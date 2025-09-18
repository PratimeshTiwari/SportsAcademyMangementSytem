import express from 'express';
import * as sportController from '../controllers/sport.controller.js';

const router = express.Router();

router.post('/', sportController.create);
router.get('/', sportController.getAll);
router.get('/:id', sportController.getById);
router.put('/:id', sportController.update);
router.delete('/:id', sportController.deleteSport);
router.get('/:id/academies', sportController.getAcademiesBySport);

export default router;