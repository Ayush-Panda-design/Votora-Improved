export const SOCKET_EVENTS = {
  JOIN_POLL: 'join_poll',
  LEAVE_POLL: 'leave_poll',
  NEW_RESPONSE: 'new_response',
  ANALYTICS_UPDATE: 'analytics_update',
  PARTICIPANT_COUNT: 'participant_count',
  POLL_EXPIRED: 'poll_expired',
  POLL_PUBLISHED: 'poll_published',
  POLL_ACTIVATED: 'poll_activated',
  START_TIMER: 'start_timer',
  TIMER_STARTED: 'timer_started',
  LEADERBOARD_UPDATE: 'leaderboard_update',
};

export const POLL_STATUS = {
  SCHEDULED: 'scheduled',
  ACTIVE: 'active',
  EXPIRED: 'expired',
  DRAFT: 'draft',
  PUBLISHED: 'published',
};

export const USER_INTERESTS = [
  'Education', 'Business', 'Research', 'Events',
  'Marketing', 'HR & Recruitment', 'Product Feedback', 'Other',
];

export const USER_ROLES = ['Teacher', 'Researcher', 'Business Owner', 'Event Organizer', 'Student', 'Other'];

export const API_URL = import.meta.env.VITE_API_URL || '/api';

export const REACTIONS = [
  { key: 'love', emoji: '❤️', label: 'Love it' },
  { key: 'like', emoji: '👍', label: 'Like it' },
  { key: 'neutral', emoji: '😐', label: 'Neutral' },
  { key: 'dislike', emoji: '👎', label: "Don't like" },
  { key: 'confused', emoji: '🤔', label: 'Confused' },
];
