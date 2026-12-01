import { Router } from 'express';
import {
  addGoal,
  editGoal,
  getGoals,
  removeGoal,
} from '../controllers/goalController.js';

const router = Router();

router.get('/', getGoals);
router.post('/', addGoal);
router.put('/:id', editGoal);
router.delete('/:id', removeGoal);

export default router;
