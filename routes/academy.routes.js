import express from 'express';
import * as academyController from '../controllers/academy.controller.js';

const router = express.Router();

router.post('/', academyController.create);
router.get('/', academyController.getAll);
router.get('/:id', academyController.getById);
router.put('/:id', academyController.update);
router.delete('/:id', academyController.softDelete);
router.delete('/:id/hard', academyController.hardDelete);
router.put('/:id/restore', academyController.restore);

export default router;