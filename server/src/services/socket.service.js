import { getIO } from '../config/socket.js';
import { SOCKET_EVENTS } from '../constants/index.js';

export const emitNewResponse = (pollId, analytics) => {
  try {
    const io = getIO();
    const updateData = { ...analytics, pollId };
    io.to(`poll:${pollId}`).emit(SOCKET_EVENTS.NEW_RESPONSE, { pollId, totalResponses: analytics.totalResponses });
    io.to(`poll:${pollId}`).emit(SOCKET_EVENTS.ANALYTICS_UPDATE, updateData);
    io.to(`analytics:${pollId}`).emit(SOCKET_EVENTS.ANALYTICS_UPDATE, updateData);
  } catch (err) {
    console.error('Socket emit error:', err.message);
  }
};

export const emitPollExpired = (pollId) => {
  try {
    const io = getIO();
    io.to(`poll:${pollId}`).emit(SOCKET_EVENTS.POLL_EXPIRED, { pollId });
  } catch (err) {
    console.error('Socket emit error:', err.message);
  }
};

export const emitPollPublished = (pollId) => {
  try {
    const io = getIO();
    io.to(`poll:${pollId}`).emit(SOCKET_EVENTS.POLL_PUBLISHED, { pollId });
  } catch (err) {
    console.error('Socket emit error:', err.message);
  }
};

export const emitPollActivated = (pollId, pollCode) => {
  try {
    const io = getIO();
    io.to(`poll:${pollId}`).emit(SOCKET_EVENTS.POLL_ACTIVATED, { pollId, pollCode });
  } catch (err) {
    console.error('Socket emit error:', err.message);
  }
};

export const emitLeaderboardUpdate = (pollId, leaderboard) => {
  try {
    const io = getIO();
    io.to(`poll:${pollId}`).emit(SOCKET_EVENTS.LEADERBOARD_UPDATE, { pollId, leaderboard });
  } catch (err) {
    console.error('Socket emit error:', err.message);
  }
};
