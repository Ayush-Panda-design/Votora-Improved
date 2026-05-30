import { useEffect, useState, useRef } from 'react';
import { useSelector } from 'react-redux';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../../../services/api';
import { connectSocket } from '../../../socket/socket';
import { SOCKET_EVENTS, REACTIONS } from '../../../utils/constants';
import Spinner from '../../../components/ui/Spinner';
import Button from '../../../components/ui/Button';
import Leaderboard from '../../../components/ui/Leaderboard';
import ShareModal from '../../../components/ui/ShareModal';
import toast from 'react-hot-toast';
import Logo from '../../../components/ui/Logo';
import { FiShare2, FiClock, FiUsers, FiCheckCircle } from 'react-icons/fi';

const PublicPollPage = () => {
  const { pollCode } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);

  const [poll, setPoll] = useState(null);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [quizResults, setQuizResults] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [expired, setExpired] = useState(false);
  const [scheduled, setScheduled] = useState(null); // { scheduledAt, title }
  const [error, setError] = useState('');
  const [participants, setParticipants] = useState(0);
  const [isCheatSubmitted, setIsCheatSubmitted] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [selectedReaction, setSelectedReaction] = useState(null);

  const [activeTimerEnd, setActiveTimerEnd] = useState(null);
  const [timeLeft, setTimeLeft] = useState(null);
  const [autoSubmitTriggered, setAutoSubmitTriggered] = useState(false);
  const [scheduledCountdown, setScheduledCountdown] = useState(null);

  // Per-question timer tracking
  const questionStartTimes = useRef({});
  const [currentQuestion, setCurrentQuestion] = useState(0);

  useEffect(() => {
    const fetchPoll = async () => {
      try {
        const res = await api.get(`/polls/public/${pollCode}`);
        const p = res.data.poll;
        if (p.isPublished) { navigate(`/poll/${pollCode}/results`); return; }
        setPoll(p);
        questionStartTimes.current[0] = Date.now();
        if (p.timeLimitSystem === 'timer' && p.timerEndTime) {
          const end = new Date(p.timerEndTime);
          if (end > new Date()) setActiveTimerEnd(end);
        } else if (p.timeLimitSystem === 'expiry' && p.expiresAt) {
          const end = new Date(p.expiresAt);
          if (end > new Date()) setActiveTimerEnd(end);
        }
      } catch (err) {
        if (err.response?.status === 410) { setExpired(true); }
        else if (err.response?.status === 403) {
          try {
            const msg = JSON.parse(err.response?.data?.message);
            if (msg.scheduled) setScheduled(msg);
            else setError(err.response?.data?.message || 'Access denied');
          } catch { setError(err.response?.data?.message || 'Access denied'); }
        } else {
          setError(err.response?.data?.message || 'Poll not found');
        }
      } finally {
        setLoading(false);
      }
    };
    fetchPoll();
  }, [pollCode, navigate]);

  // Scheduled countdown
  useEffect(() => {
    if (!scheduled?.scheduledAt) return;
    const interval = setInterval(() => {
      const diff = Math.max(0, Math.floor((new Date(scheduled.scheduledAt) - Date.now()) / 1000));
      setScheduledCountdown(diff);
      if (diff === 0) { clearInterval(interval); window.location.reload(); }
    }, 1000);
    return () => clearInterval(interval);
  }, [scheduled]);

  useEffect(() => {
    if (!poll) return;
    const socket = connectSocket();
    socket.emit(SOCKET_EVENTS.JOIN_POLL, poll._id);
    socket.on(SOCKET_EVENTS.PARTICIPANT_COUNT, ({ count }) => setParticipants(count));
    socket.on(SOCKET_EVENTS.POLL_EXPIRED, () => setExpired(true));
    socket.on(SOCKET_EVENTS.POLL_PUBLISHED, () => navigate(`/poll/${pollCode}/results`));
    socket.on(SOCKET_EVENTS.POLL_ACTIVATED, () => window.location.reload());
    socket.on(SOCKET_EVENTS.TIMER_STARTED, ({ endTime }) => {
      const end = new Date(endTime);
      if (end > new Date()) setActiveTimerEnd(end);
    });
    socket.on(SOCKET_EVENTS.LEADERBOARD_UPDATE, ({ leaderboard: lb }) => setLeaderboard(lb || []));
    return () => {
      socket.emit(SOCKET_EVENTS.LEAVE_POLL, poll._id);
      socket.off(SOCKET_EVENTS.PARTICIPANT_COUNT);
      socket.off(SOCKET_EVENTS.POLL_EXPIRED);
      socket.off(SOCKET_EVENTS.POLL_PUBLISHED);
      socket.off(SOCKET_EVENTS.POLL_ACTIVATED);
      socket.off(SOCKET_EVENTS.TIMER_STARTED);
      socket.off(SOCKET_EVENTS.LEADERBOARD_UPDATE);
    };
  }, [poll, pollCode, navigate]);

  useEffect(() => {
    if (!activeTimerEnd) return;
    const interval = setInterval(() => {
      const remaining = Math.floor((activeTimerEnd - new Date()) / 1000);
      if (remaining <= 0) { clearInterval(interval); setTimeLeft(null); setActiveTimerEnd(null); handleAutoSubmit(); }
      else setTimeLeft(remaining);
    }, 1000);
    return () => clearInterval(interval);
  }, [activeTimerEnd]);

  // Anti-cheat
  useEffect(() => {
    if (!poll?.cheatProtection || submitted) return;
    const handler = () => {
      if (document.hidden && !isCheatSubmitted) {
        setIsCheatSubmitted(true);
        toast.error('⚠️ Tab switch detected! Auto-submitting...');
        handleAutoSubmit();
      }
    };
    document.addEventListener('visibilitychange', handler);
    return () => document.removeEventListener('visibilitychange', handler);
  }, [poll, submitted, isCheatSubmitted]);

  const trackQuestionTime = (nextIdx) => {
    const now = Date.now();
    const prev = currentQuestion;
    const elapsed = questionStartTimes.current[prev]
      ? Math.round((now - questionStartTimes.current[prev]) / 1000)
      : null;
    setAnswers(a => ({
      ...a,
      [`time_${prev}`]: elapsed,
    }));
    setCurrentQuestion(nextIdx);
    questionStartTimes.current[nextIdx] = now;
  };

  const handleAutoSubmit = async () => {
    if (autoSubmitTriggered) return;
    setAutoSubmitTriggered(true);
    const formattedAnswers = poll.questions.map((_, qIdx) => ({
      questionIndex: qIdx,
      selectedOption: answers[qIdx] || null,
      timeTaken: answers[`time_${qIdx}`] || null,
    }));
    try {
      const totalTimeTaken = poll.questions.reduce((s, _, i) => s + (answers[`time_${i}`] || 0), 0);
      const res = await api.post(`/responses/${poll._id}/auto`, {
        answers: formattedAnswers,
        totalTimeTaken,
        respondentName: user?.name || 'Anonymous',
      });
      setQuizResults(res.data.quizResult);
      if (res.data.leaderboard) setLeaderboard(res.data.leaderboard);
      setSubmitted(true);
    } catch {}
  };

  const handleSubmit = async () => {
    if (!poll) return;
    // Validate required
    const missing = poll.questions
      .map((q, i) => ({ q, i }))
      .filter(({ q, i }) => q.required && !answers[i]);
    if (missing.length > 0) {
      toast.error(`Please answer: "${missing[0].q.question}"`);
      return;
    }
    setSubmitting(true);
    try {
      const now = Date.now();
      const lastQ = currentQuestion;
      const lastElapsed = questionStartTimes.current[lastQ]
        ? Math.round((now - questionStartTimes.current[lastQ]) / 1000)
        : null;
      const timings = { ...answers, [`time_${lastQ}`]: lastElapsed };

      const formattedAnswers = poll.questions.map((_, qIdx) => ({
        questionIndex: qIdx,
        selectedOption: timings[qIdx] || null,
        timeTaken: timings[`time_${qIdx}`] || null,
      }));
      const totalTimeTaken = poll.questions.reduce((s, _, i) => s + (timings[`time_${i}`] || 0), 0);

      const res = await api.post(`/responses/${poll._id}`, {
        answers: formattedAnswers,
        totalTimeTaken,
        respondentName: user?.name || 'Anonymous',
        reaction: selectedReaction,
      });
      setQuizResults(res.data.quizResult);
      if (res.data.leaderboard) setLeaderboard(res.data.leaderboard);
      setSubmitted(true);
      toast.success('Response submitted!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit');
    } finally {
      setSubmitting(false);
    }
  };

  // ─── STATES ──────────────────────────────────────────────
  if (loading) return (
    <div className="min-h-screen bg-[#080c12] flex items-center justify-center">
      <Spinner size="lg" />
    </div>
  );

  // Scheduled waiting room
  if (scheduled) return (
    <div className="min-h-screen bg-[#080c12] flex flex-col items-center justify-center px-4 text-center">
      <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-3xl mb-6 animate-pulse">⏳</div>
      <h1 className="text-2xl font-bold text-white mb-2">{scheduled.title || 'Poll Coming Soon'}</h1>
      <p className="text-gray-400 mb-6 text-sm">This poll is scheduled and will go live automatically.</p>
      {scheduledCountdown !== null && (
        <div className="bg-[#111] border border-amber-500/20 rounded-2xl px-8 py-5 mb-6">
          <p className="text-xs text-gray-600 uppercase tracking-widest mb-2">Starts in</p>
          <div className="flex gap-4 text-center">
            {[
              { v: Math.floor(scheduledCountdown / 3600), l: 'hrs' },
              { v: Math.floor((scheduledCountdown % 3600) / 60), l: 'min' },
              { v: scheduledCountdown % 60, l: 'sec' },
            ].map(({ v, l }) => (
              <div key={l}>
                <p className="text-3xl font-black text-amber-400 tabular-nums">{String(v).padStart(2, '0')}</p>
                <p className="text-xs text-gray-600">{l}</p>
              </div>
            ))}
          </div>
        </div>
      )}
      <p className="text-xs text-gray-600">Scheduled for {new Date(scheduled.scheduledAt).toLocaleString()}</p>
    </div>
  );

  if (expired) return (
    <div className="min-h-screen bg-[#080c12] flex flex-col items-center justify-center px-4 text-center">
      <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-3xl mb-6">⏰</div>
      <h1 className="text-2xl font-bold text-white mb-2">This poll has expired</h1>
      <p className="text-gray-400 mb-6">Voting is now closed.</p>
      <Link to="/" className="px-6 py-3 bg-sky-500 text-white rounded-xl font-semibold hover:bg-sky-400 transition">Go Home</Link>
    </div>
  );

  if (error) return (
    <div className="min-h-screen bg-[#080c12] flex flex-col items-center justify-center px-4 text-center">
      <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-2xl mb-6">❌</div>
      <h1 className="text-2xl font-bold text-white mb-2">Unable to load poll</h1>
      <p className="text-gray-400 mb-6">{error}</p>
      <Link to="/login" state={{ from: `/poll/${pollCode}` }} className="px-6 py-3 bg-sky-500 text-white rounded-xl font-semibold hover:bg-sky-400 transition">Sign In</Link>
    </div>
  );

  // ─── SUBMITTED STATE ──────────────────────────────────────
  if (submitted) return (
    <div className="min-h-screen bg-[#080c12] text-white">
      {shareOpen && <ShareModal pollCode={pollCode} pollTitle={poll?.title} onClose={() => setShareOpen(false)} />}
      <div className="max-w-xl mx-auto px-4 py-12">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center mb-8">
          <div className="w-20 h-20 rounded-full bg-emerald-500/15 border-2 border-emerald-500/40 flex items-center justify-center text-4xl mx-auto mb-4">✓</div>
          <h1 className="text-2xl font-bold text-white mb-1">Response Submitted!</h1>
          <p className="text-gray-400 text-sm">Thank you for participating.</p>
        </motion.div>

        {quizResults && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="bg-[#111] border border-white/10 rounded-2xl p-6 mb-6">
            <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <FiCheckCircle className="text-emerald-400" /> Your Results
            </h2>
            <div className="flex items-center justify-center gap-8 mb-6">
              <div className="text-center">
                <p className="text-4xl font-black text-sky-400">{quizResults.score}</p>
                <p className="text-xs text-gray-500">Score</p>
              </div>
              <div className="text-center">
                <p className="text-4xl font-black text-gray-400">{quizResults.maxScore}</p>
                <p className="text-xs text-gray-500">Total</p>
              </div>
              <div className="text-center">
                <p className="text-4xl font-black text-amber-400">{quizResults.percentage}%</p>
                <p className="text-xs text-gray-500">Score</p>
              </div>
            </div>
            <div className="space-y-2">
              {quizResults.answers.map((a, i) => (
                <div key={i} className={`flex items-center gap-3 p-3 rounded-xl ${a.isCorrect ? 'bg-emerald-500/10 border border-emerald-500/20' : a.selectedOption ? 'bg-red-500/10 border border-red-500/20' : 'bg-white/5 border border-white/5'}`}>
                  <span className="text-sm">{a.isCorrect ? '✅' : a.selectedOption ? '❌' : '⬜'}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-400 truncate">Q{i + 1}: {a.selectedOption || 'Skipped'}</p>
                    {!a.isCorrect && a.correctOption && (
                      <p className="text-xs text-emerald-400">Correct: {a.correctOption}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Leaderboard */}
        {poll?.isQuiz && leaderboard.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
            className="bg-[#111] border border-white/10 rounded-2xl p-6 mb-6">
            <h2 className="text-lg font-bold text-white mb-4">🏆 Live Leaderboard</h2>
            <Leaderboard leaderboard={leaderboard} compact />
          </motion.div>
        )}

        <div className="flex gap-3 justify-center">
          <button onClick={() => setShareOpen(true)} className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400 hover:bg-sky-500/20 transition text-sm font-semibold">
            <FiShare2 /> Share
          </button>
          <Link to="/" className="px-5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-gray-300 hover:bg-white/10 transition text-sm font-semibold">Go Home</Link>
        </div>
      </div>
    </div>
  );

  // ─── MAIN POLL UI ─────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#080c12] text-white">
      {shareOpen && <ShareModal pollCode={pollCode} pollTitle={poll?.title} onClose={() => setShareOpen(false)} />}

      {/* Top bar */}
      <div className="sticky top-0 z-40 bg-[#080c12]/90 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between">
          <Logo />
          <div className="flex items-center gap-3">
            {timeLeft !== null && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg font-mono font-bold text-[12px] animate-pulse">
                <FiClock size={11} /> {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}
              </div>
            )}
            <div className="flex items-center gap-1.5 text-[12px] text-gray-500">
              <FiUsers size={12} /><span>{participants}</span>
            </div>
            <button onClick={() => setShareOpen(true)} className="p-2 rounded-lg hover:bg-white/5 text-gray-500 hover:text-sky-400 transition">
              <FiShare2 size={14} />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-10">
        {/* Header */}
        <div className="mb-8">
          {poll.isQuiz && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-400 text-[11px] font-bold uppercase tracking-wide mb-3">
              Quiz Mode
            </span>
          )}
          <h1 className="text-2xl font-bold text-white mb-2">{poll.title}</h1>
          {poll.description && <p className="text-gray-400 text-sm leading-relaxed">{poll.description}</p>}
          {poll.tags?.length > 0 && (
            <div className="flex gap-2 flex-wrap mt-3">
              {poll.tags.map(t => <span key={t} className="px-2 py-0.5 rounded-md bg-white/5 text-[11px] text-gray-500">#{t}</span>)}
            </div>
          )}
        </div>

        {/* Questions */}
        <div className="space-y-6">
          {poll.questions.map((q, qIdx) => (
            <motion.div key={qIdx} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: qIdx * 0.08 }}
              className="bg-[#111] border border-white/[0.07] rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-white/5 bg-white/[0.02]">
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-lg bg-sky-500/10 flex items-center justify-center text-sky-400 text-[11px] font-bold flex-shrink-0 mt-0.5">{qIdx + 1}</div>
                  <div>
                    <p className="text-sm font-semibold text-white leading-snug">{q.question}</p>
                    {q.required && <p className="text-[10px] text-gray-600 mt-0.5">Required</p>}
                  </div>
                </div>
              </div>

              {/* Question image */}
              {q.imageUrl && (
                <div className="px-5 pt-4">
                  <img src={q.imageUrl} alt="question" className="w-full max-h-48 object-cover rounded-xl border border-white/5" onError={(e) => e.target.style.display = 'none'} />
                </div>
              )}

              <div className="p-5 space-y-2.5">
                {q.options.map((opt, oIdx) => {
                  const selected = answers[qIdx] === opt;
                  return (
                    <button key={oIdx} type="button"
                      onClick={() => {
                        if (currentQuestion !== qIdx) trackQuestionTime(qIdx);
                        setAnswers(a => ({ ...a, [qIdx]: opt }));
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border text-left text-sm transition-all ${
                        selected
                          ? 'border-sky-500/50 bg-sky-500/10 text-sky-300'
                          : 'border-white/5 bg-white/[0.02] text-gray-300 hover:border-white/15 hover:bg-white/5'
                      }`}>
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                        selected ? 'border-sky-500 bg-sky-500' : 'border-white/20'
                      }`}>
                        {selected && <div className="w-2 h-2 rounded-full bg-white" />}
                      </div>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          ))}
        </div>

        {/* Reaction picker */}
        {poll.reactionEnabled && (
          <div className="mt-8 bg-[#111] border border-white/[0.07] rounded-2xl p-5">
            <p className="text-sm font-semibold text-gray-300 mb-3">How do you feel about this poll?</p>
            <div className="flex gap-3">
              {REACTIONS.map(r => (
                <button key={r.key} type="button" onClick={() => setSelectedReaction(r.key)}
                  className={`flex flex-col items-center gap-1 px-3 py-2 rounded-xl border transition-all ${
                    selectedReaction === r.key
                      ? 'border-sky-500/50 bg-sky-500/10'
                      : 'border-white/5 hover:border-white/15 hover:bg-white/5'
                  }`} title={r.label}>
                  <span className="text-xl">{r.emoji}</span>
                  <span className="text-[10px] text-gray-500">{r.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Submit */}
        <div className="mt-8">
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="w-full py-4 bg-sky-500 hover:bg-sky-400 text-white font-bold rounded-2xl shadow-lg shadow-sky-500/20 transition-all disabled:opacity-50 text-base"
          >
            {submitting ? 'Submitting...' : poll.isQuiz ? 'Submit Quiz' : 'Submit Response'}
          </button>
          <p className="text-center text-[11px] text-gray-700 mt-3">
            {poll.isAnonymous ? 'Your response is anonymous.' : 'Your identity will be recorded.'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default PublicPollPage;
