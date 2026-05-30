import Response from '../models/Response.js';
import Poll from '../models/Poll.js';
import Analytics from '../models/Analytics.js';
import ApiError from '../utils/ApiError.js';
import calculateAnalytics from '../utils/calculateAnalytics.js';
import { computeLeaderboard } from './leaderboard.service.js';

export const submitResponseService = async (pollId, answers, userId, ipAddress, isAutoSubmitted = false, meta = {}) => {
  const poll = await Poll.findById(pollId);
  if (!poll) throw new ApiError(404, 'Poll not found');

  if (poll.status === 'scheduled') throw new ApiError(403, 'This poll has not started yet.');

  if (poll.isQuiz && !userId) {
    throw new ApiError(401, 'You must be logged in to participate in this quiz.');
  }

  if (poll.timeLimitSystem === 'expiry' && poll.expiresAt && new Date() > new Date(poll.expiresAt)) {
    throw new ApiError(410, 'This poll has expired and is no longer accepting responses.');
  }

  if (poll.timeLimitSystem === 'timer') {
    if (!poll.timerEndTime) {
      throw new ApiError(403, 'This poll has not started yet. Please wait for the creator to start the timer.');
    }
    if (new Date() > new Date(poll.timerEndTime)) {
      throw new ApiError(410, 'The timer for this poll has ended. No further responses are accepted.');
    }
  }

  if (poll.isPublished) {
    throw new ApiError(403, 'This poll has already been published and is no longer accepting new responses.');
  }

  if (userId) {
    const existingResponse = await Response.findOne({ pollId, respondent: userId });
    if (existingResponse) throw new ApiError(400, 'You have already responded to this poll.');
  } else if (ipAddress) {
    const existingResponse = await Response.findOne({ pollId, ipAddress });
    if (existingResponse) throw new ApiError(400, 'You have already responded to this poll from this device.');
  }

  if (!isAutoSubmitted) {
    const mandatoryQuestions = poll.questions.map((q, i) => ({ ...q.toObject(), index: i })).filter((q) => q.required);
    for (const mq of mandatoryQuestions) {
      const answer = answers.find((a) => a.questionIndex === mq.index);
      if (!answer || !answer.selectedOption) {
        throw new ApiError(400, `Question "${mq.question}" is mandatory and requires an answer.`);
      }
    }
  }

  const enrichedAnswers = answers.map((a) => ({
    questionIndex: a.questionIndex,
    questionText: poll.questions[a.questionIndex]?.question || '',
    selectedOption: a.selectedOption || null,
    timeTaken: a.timeTaken || null,
  }));

  // Calculate score for quizzes
  let score = 0;
  const maxScore = poll.isQuiz ? poll.questions.length : 0;
  if (poll.isQuiz) {
    enrichedAnswers.forEach((a) => {
      const q = poll.questions[a.questionIndex];
      if (q && q.correctOption !== null && q.options[q.correctOption] === a.selectedOption) {
        score++;
      }
    });
  }

  const totalTimeTaken = meta.totalTimeTaken || enrichedAnswers.reduce((s, a) => s + (a.timeTaken || 0), 0);

  const response = await Response.create({
    pollId,
    respondent: userId || null,
    respondentName: meta.respondentName || 'Anonymous',
    answers: enrichedAnswers,
    ipAddress,
    score,
    maxScore,
    totalTimeTaken,
    isAutoSubmitted,
    reaction: meta.reaction || null,
  });

  await Poll.findByIdAndUpdate(pollId, { $inc: { totalResponses: 1 } });

  const stats = await calculateAnalytics(pollId);
  await Analytics.findOneAndUpdate(
    { pollId },
    { totalResponses: stats.totalResponses, questionStats: stats.questionStats, updatedAt: new Date() },
    { upsert: true, new: true }
  );

  // Build leaderboard for quizzes
  let leaderboard = null;
  if (poll.isQuiz) {
    leaderboard = await computeLeaderboard(pollId);
  }

  const quizResult = poll.isQuiz
    ? { score, maxScore, percentage: maxScore > 0 ? Math.round((score / maxScore) * 100) : 0, answers: enrichedAnswers.map((a) => {
        const q = poll.questions[a.questionIndex];
        return {
          questionIndex: a.questionIndex,
          selectedOption: a.selectedOption,
          correctOption: q?.correctOption !== null ? q?.options[q?.correctOption] : null,
          isCorrect: q?.correctOption !== null && q?.options[q?.correctOption] === a.selectedOption,
        };
      }) }
    : null;

  return { response, stats, quizResult, leaderboard };
};

export const getResponsesService = async (pollId, userId) => {
  const poll = await Poll.findById(pollId);
  if (!poll) throw new ApiError(404, 'Poll not found');
  if (poll.createdBy.toString() !== userId.toString())
    throw new ApiError(403, 'Not authorised to view responses for this poll');

  const responses = await Response.find({ pollId }).populate('respondent', 'name email');
  return responses;
};
