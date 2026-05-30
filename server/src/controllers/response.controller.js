import asyncHandler from '../utils/asyncHandler.js';
import { submitResponseService, getResponsesService } from '../services/response.service.js';
import { emitNewResponse, emitLeaderboardUpdate } from '../services/socket.service.js';

export const submitResponse = asyncHandler(async (req, res) => {
  const { pollId } = req.params;
  const { answers, totalTimeTaken, respondentName, reaction } = req.body;
  const userId = req.user?._id || null;
  const ipAddress = req.ip;

  const { response, stats, quizResult, leaderboard } = await submitResponseService(
    pollId, answers, userId, ipAddress, false,
    { totalTimeTaken, respondentName, reaction }
  );

  emitNewResponse(pollId, stats);
  if (leaderboard) emitLeaderboardUpdate(pollId, leaderboard);

  res.status(201).json({ success: true, response, quizResult, leaderboard });
});

export const autoSubmitResponse = asyncHandler(async (req, res) => {
  const { pollId } = req.params;
  const { answers, totalTimeTaken, respondentName } = req.body;
  const userId = req.user?._id || null;
  const ipAddress = req.ip;

  const { response, stats, quizResult, leaderboard } = await submitResponseService(
    pollId, answers, userId, ipAddress, true,
    { totalTimeTaken, respondentName }
  );

  emitNewResponse(pollId, stats);
  if (leaderboard) emitLeaderboardUpdate(pollId, leaderboard);

  res.status(201).json({ success: true, response, quizResult, leaderboard });
});

export const getResponses = asyncHandler(async (req, res) => {
  const responses = await getResponsesService(req.params.pollId, req.user._id);
  res.status(200).json({ success: true, responses });
});
