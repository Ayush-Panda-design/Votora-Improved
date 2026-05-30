import mongoose from 'mongoose';
import { POLL_STATUS } from '../constants/index.js';

const questionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true },
    options: { type: [String], required: true, validate: [(arr) => arr.length >= 2, 'At least 2 options required'] },
    correctOption: { type: Number, default: null },
    required: { type: Boolean, default: true },
    // Multimedia support
    imageUrl: { type: String, default: null },
    optionImages: { type: [String], default: [] },
  },
  { _id: true }
);

const pollSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, maxlength: 1000 },
    coverImage: { type: String, default: null },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    isQuiz: { type: Boolean, default: false },
    cheatProtection: { type: Boolean, default: false },
    isAnonymous: { type: Boolean, default: true },
    requiresAuth: { type: Boolean, default: false },
    timeLimitSystem: { type: String, enum: ['none', 'expiry', 'timer'], default: 'none' },
    timerDuration: { type: Number, default: null },
    expiresAt: { type: Date, default: null },
    timerEndTime: { type: Date, default: null },
    // Scheduled poll support
    scheduledAt: { type: Date, default: null },
    isPublished: { type: Boolean, default: false },
    pollCode: { type: String, required: true, unique: true, uppercase: true },
    status: { type: String, enum: Object.values(POLL_STATUS), default: POLL_STATUS.ACTIVE },
    questions: { type: [questionSchema], validate: [(arr) => arr.length >= 1, 'At least 1 question required'] },
    totalResponses: { type: Number, default: 0 },
    // Tags for organization
    tags: { type: [String], default: [] },
    // Mood/reaction tracking (unique feature)
    reactionEnabled: { type: Boolean, default: false },
  },
  { timestamps: true }
);

pollSchema.methods.isExpired = function () {
  if (!this.expiresAt) return false;
  return new Date() > new Date(this.expiresAt);
};

pollSchema.methods.isScheduledAndReady = function () {
  if (!this.scheduledAt) return false;
  return new Date() >= new Date(this.scheduledAt);
};

const Poll = mongoose.model('Poll', pollSchema);
export default Poll;
