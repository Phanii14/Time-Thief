import { Router } from 'express';
import {
  addActivity,
  editActivity,
  getActivities,
  removeActivity,
} from '../controllers/activityController.js';

const router = Router();

router.get('/', getActivities);
router.post('/', addActivity);
router.put('/:id', editActivity);
router.delete('/:id', removeActivity);

export default router;
