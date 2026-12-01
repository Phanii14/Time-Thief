import { Router } from 'express';
import {
  get24HourBreakdown,
  getDashboardData,
  getTimeAnalytics,
  getTimeThiefInsights,
} from '../controllers/analyticsController.js';

const router = Router();

router.get('/dashboard', getDashboardData);
router.get('/breakdown-24h', get24HourBreakdown);
router.get('/summary', getTimeAnalytics);
router.get('/time-thief', getTimeThiefInsights);

export default router;
