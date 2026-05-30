import Response from '../models/Response.js';

/**
 * Compute live leaderboard for a quiz poll.
 * Returns top N entries sorted by score desc, then time asc.
 */
export const computeLeaderboard = async (pollId, limit = 20) => {
  const responses = await Response.find({ pollId, maxScore: { $gt: 0 } })
    .populate('respondent', 'name avatar')
    .sort({ score: -1, totalTimeTaken: 1 })
    .limit(limit);

  return responses.map((r, idx) => ({
    rank: idx + 1,
    name: r.respondent?.name || r.respondentName || 'Anonymous',
    avatar: r.respondent?.avatar || null,
    score: r.score,
    maxScore: r.maxScore,
    percentage: r.maxScore > 0 ? Math.round((r.score / r.maxScore) * 100) : 0,
    timeTaken: r.totalTimeTaken,
    respondentId: r.respondent?._id || null,
  }));
};
