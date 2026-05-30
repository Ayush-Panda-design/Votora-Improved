import asyncHandler from '../utils/asyncHandler.js';
import { getAnalyticsService } from '../services/analytics.service.js';
import { computeLeaderboard } from '../services/leaderboard.service.js';
import Poll from '../models/Poll.js';
import ApiError from '../utils/ApiError.js';

export const getAnalytics = asyncHandler(async (req, res) => {
  const data = await getAnalyticsService(req.params.pollId, req.user._id);
  res.status(200).json({ success: true, ...data });
});

export const getLeaderboard = asyncHandler(async (req, res) => {
  const poll = await Poll.findById(req.params.pollId);
  if (!poll) throw new ApiError(404, 'Poll not found');
  if (poll.createdBy.toString() !== req.user._id.toString())
    throw new ApiError(403, 'Not authorised');
  const leaderboard = await computeLeaderboard(req.params.pollId);
  res.status(200).json({ success: true, leaderboard });
});
