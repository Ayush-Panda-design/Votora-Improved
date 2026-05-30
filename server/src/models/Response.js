import mongoose from 'mongoose';

const answerSchema = new mongoose.Schema(
  {
    questionIndex: { type: Number, required: true },
    questionText: { type: String },
    selectedOption: { type: String, default: null },
    timeTaken: { type: Number, default: null }, // seconds per question
  },
  { _id: false }
);

const responseSchema = new mongoose.Schema(
  {
    pollId: { type: mongoose.Schema.Types.ObjectId, ref: 'Poll', required: true },
    respondent: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    respondentName: { type: String, default: 'Anonymous' },
    answers: { type: [answerSchema], required: true },
    submittedAt: { type: Date, default: Date.now },
    ipAddress: { type: String },
    // Quiz scoring
    score: { type: Number, default: 0 },
    maxScore: { type: Number, default: 0 },
    totalTimeTaken: { type: Number, default: 0 }, // total seconds
    isAutoSubmitted: { type: Boolean, default: false },
    // Mood reaction
    reaction: { type: String, enum: ['love', 'like', 'neutral', 'dislike', 'confused', null], default: null },
  },
  { timestamps: true }
);

const Response = mongoose.model('Response', responseSchema);
export default Response;
