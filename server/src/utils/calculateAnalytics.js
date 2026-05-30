import mongoose from 'mongoose';

const calculateAnalytics = async (pollId) => {
  const Response = mongoose.model('Response');
  const Poll = mongoose.model('Poll');

  const poll = await Poll.findById(pollId);
  if (!poll) return null;

  const objectId = new mongoose.Types.ObjectId(pollId);

  const totalResponses = await Response.countDocuments({ pollId: objectId });

  const aggResult = await Response.aggregate([
    { $match: { pollId: objectId } },
    { $unwind: '$answers' },
    { $match: { 'answers.selectedOption': { $ne: null } } },
    {
      $group: {
        _id: { questionIndex: '$answers.questionIndex', selectedOption: '$answers.selectedOption' },
        count: { $sum: 1 },
      },
    },
    {
      $group: {
        _id: '$_id.questionIndex',
        options: { $push: { option: '$_id.selectedOption', count: '$count' } },
      },
    },
  ]);

  const aggMap = {};
  aggResult.forEach((item) => { aggMap[item._id] = item; });

  // Time-series: responses over time (hourly buckets)
  const timeSeriesRaw = await Response.aggregate([
    { $match: { pollId: objectId } },
    {
      $group: {
        _id: {
          year: { $year: '$submittedAt' },
          month: { $month: '$submittedAt' },
          day: { $dayOfMonth: '$submittedAt' },
          hour: { $hour: '$submittedAt' },
        },
        count: { $sum: 1 },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1, '_id.hour': 1 } },
  ]);

  const timeSeries = timeSeriesRaw.map((t) => ({
    label: `${t._id.month}/${t._id.day} ${t._id.hour}:00`,
    count: t.count,
  }));

  // Avg time taken (for quizzes)
  const avgTimeResult = await Response.aggregate([
    { $match: { pollId: objectId, totalTimeTaken: { $gt: 0 } } },
    { $group: { _id: null, avg: { $avg: '$totalTimeTaken' } } },
  ]);
  const avgTimeTaken = avgTimeResult[0]?.avg || 0;

  // Score distribution (for quizzes)
  const scoreDistRaw = await Response.aggregate([
    { $match: { pollId: objectId, maxScore: { $gt: 0 } } },
    {
      $project: {
        scorePct: {
          $multiply: [{ $divide: ['$score', '$maxScore'] }, 100],
        },
      },
    },
    {
      $bucket: {
        groupBy: '$scorePct',
        boundaries: [0, 20, 40, 60, 80, 101],
        default: 'Other',
        output: { count: { $sum: 1 } },
      },
    },
  ]);

  const scoreDist = scoreDistRaw.map((b) => ({
    range: b._id === 'Other' ? 'Other' : `${b._id}-${b._id + 20}%`,
    count: b.count,
  }));

  // Reaction counts
  const reactionRaw = await Response.aggregate([
    { $match: { pollId: objectId, reaction: { $ne: null } } },
    { $group: { _id: '$reaction', count: { $sum: 1 } } },
  ]);
  const reactions = {};
  reactionRaw.forEach((r) => { reactions[r._id] = r.count; });

  // Completion rate
  const completionRaw = await Response.aggregate([
    { $match: { pollId: objectId } },
    { $project: { answered: { $size: '$answers' } } },
    { $group: { _id: null, avgAnswered: { $avg: '$answered' } } },
  ]);
  const avgAnswered = completionRaw[0]?.avgAnswered || 0;
  const completionRate = poll.questions.length > 0
    ? Math.round((avgAnswered / poll.questions.length) * 100)
    : 0;

  // Peak hour
  const peakHour = timeSeriesRaw.length > 0
    ? timeSeriesRaw.reduce((max, t) => t.count > max.count ? t : max, timeSeriesRaw[0])
    : null;

  // Return-visitor rate (users who answered same poll)
  const uniqueRespondents = await Response.distinct('respondent', { pollId: objectId, respondent: { $ne: null } });

  const questionStats = poll.questions.map((question, qIndex) => {
    const aggData = aggMap[qIndex] || { options: [] };
    const optionCounts = {};
    question.options.forEach((opt) => { optionCounts[opt] = 0; });
    let totalForQuestion = 0;
    aggData.options.forEach((optData) => {
      if (optionCounts[optData.option] !== undefined) {
        optionCounts[optData.option] = optData.count;
        totalForQuestion += optData.count;
      }
    });
    const optionPercentages = {};
    Object.entries(optionCounts).forEach(([opt, count]) => {
      optionPercentages[opt] = totalForQuestion > 0 ? Math.round((count / totalForQuestion) * 100) : 0;
    });
    return {
      questionIndex: qIndex,
      questionText: question.question,
      options: question.options,
      optionCounts,
      optionPercentages,
      totalAnswered: totalForQuestion,
      skipped: totalResponses - totalForQuestion,
    };
  });

  return {
    totalResponses,
    questionStats,
    timeSeries,
    avgTimeTaken: Math.round(avgTimeTaken),
    scoreDist,
    reactions,
    completionRate,
    peakHour: peakHour ? `${peakHour._id.month}/${peakHour._id.day} ${peakHour._id.hour}:00` : null,
    uniqueRespondents: uniqueRespondents.length,
    dropOffRate: totalResponses > 0 ? Math.round(((totalResponses - completionRaw[0]?.count || 0) / totalResponses) * 100) : 0,
  };
};

export default calculateAnalytics;
