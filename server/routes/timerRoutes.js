import { Router } from 'express';
import {
  cancelTimer,
  getActiveTimer,
  getRecentTimers,
  pauseTimer,
  resumeTimer,
  startTimer,
  stopTimer,
} from '../controllers/timerController.js';

const router = Router();

router.get('/active', getActiveTimer);
router.get('/recent', getRecentTimers);
router.post('/start', startTimer);
router.post('/pause', pauseTimer);
router.post('/resume', resumeTimer);
router.post('/stop', stopTimer);
router.post('/cancel', cancelTimer);

export default router;
