import express from 'express';
import { getAnalytics, getLeaderboard } from '../controllers/analytics.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();
router.use(protect);
router.get('/:pollId', getAnalytics);
router.get('/:pollId/leaderboard', getLeaderboard);

export default router;
