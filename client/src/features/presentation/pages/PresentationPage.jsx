import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import { FiArrowLeft, FiArrowRight, FiShare2, FiUsers, FiMaximize, FiMinimize } from 'react-icons/fi';
import api from '../../../services/api';
import { connectSocket } from '../../../socket/socket';
import { SOCKET_EVENTS, REACTIONS } from '../../../utils/constants';
import { CHART_COLORS } from '../../../utils/helpers';
import Spinner from '../../../components/ui/Spinner';
import ShareModal from '../../../components/ui/ShareModal';
import Leaderboard from '../../../components/ui/Leaderboard';
import { QRCodeSVG } from 'qrcode.react';

const PresentationPage = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentQ, setCurrentQ] = useState(0);
  const [participants, setParticipants] = useState(0);
  const [shareOpen, setShareOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showQR, setShowQR] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const res = await api.get(`/analytics/${id}`);
      setData(res.data);
      if (res.data.poll?.isQuiz) {
        try {
          const lb = await api.get(`/analytics/${id}/leaderboard`);
          setLeaderboard(lb.data.leaderboard || []);
        } catch {}
      }
    } catch {}
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    if (!data) return;
    const socket = connectSocket();
    socket.emit('join_analytics', id);
    socket.emit(SOCKET_EVENTS.JOIN_POLL, id);
    socket.on(SOCKET_EVENTS.ANALYTICS_UPDATE, (updated) => {
      setData(prev => prev ? { ...prev, stats: updated } : prev);
    });
    socket.on(SOCKET_EVENTS.PARTICIPANT_COUNT, ({ count }) => setParticipants(count));
    socket.on(SOCKET_EVENTS.LEADERBOARD_UPDATE, ({ leaderboard: lb }) => setLeaderboard(lb || []));
    return () => {
      socket.off(SOCKET_EVENTS.ANALYTICS_UPDATE);
      socket.off(SOCKET_EVENTS.PARTICIPANT_COUNT);
      socket.off(SOCKET_EVENTS.LEADERBOARD_UPDATE);
    };
  }, [data, id]);

  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'ArrowRight') nextQ();
      if (e.key === 'ArrowLeft') prevQ();
      if (e.key === 'l' || e.key === 'L') setShowLeaderboard(p => !p);
      if (e.key === 'q' || e.key === 'Q') setShowQR(p => !p);
      if (e.key === 'f' || e.key === 'F') toggleFullscreen();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setFullscreen(false);
    }
  };

  if (loading) return <div className="min-h-screen bg-[#050810] flex items-center justify-center"><Spinner size="lg" /></div>;
  if (!data) return <div className="min-h-screen bg-[#050810] flex items-center justify-center text-gray-400">No data</div>;

  const { poll, stats } = data;
  const questions = poll.questions || [];
  const total = stats?.totalResponses ?? 0;
  const questionStats = stats?.questionStats ?? [];
  const qs = questionStats[currentQ] || {};
  const chartData = Object.entries(qs.optionCounts || {}).map(([name, value]) => ({ name, value }));
  const maxVotes = Math.max(...chartData.map(d => d.value), 1);
  const pollUrl = `${window.location.origin}/poll/${poll.pollCode}`;
  const reactions = stats?.reactions || {};

  const nextQ = () => setCurrentQ(c => Math.min(c + 1, questions.length - 1));
  const prevQ = () => setCurrentQ(c => Math.max(c - 1, 0));

  return (
    <div className="min-h-screen bg-[#050810] text-white flex flex-col overflow-hidden">
      {shareOpen && <ShareModal pollCode={poll.pollCode} pollTitle={poll.title} onClose={() => setShareOpen(false)} />}

      {/* Top HUD */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-[#080c14]/80 backdrop-blur-xl z-30">
        <div className="flex items-center gap-4">
          <Link to={`/polls/${id}/analytics`} className="w-9 h-9 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center text-gray-500 hover:text-white transition">
            <FiArrowLeft size={15} />
          </Link>
          <div>
            <p className="text-xs text-gray-600 uppercase tracking-widest font-bold">Presentation Mode</p>
            <p className="text-[15px] font-bold text-gray-200 max-w-[300px] truncate">{poll.title}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-emerald-400 text-[12px] font-bold">{total} responses</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-sky-500/10 border border-sky-500/20 rounded-xl">
            <FiUsers size={11} className="text-sky-400" />
            <span className="text-sky-400 text-[12px] font-bold">{participants} live</span>
          </div>
          <button onClick={() => setShowQR(p => !p)} className={`px-3 py-1.5 rounded-xl text-[12px] font-bold border transition ${showQR ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' : 'bg-white/5 border-white/5 text-gray-500 hover:text-white'}`}>QR</button>
          <button onClick={() => setShowLeaderboard(p => !p)} className={`px-3 py-1.5 rounded-xl text-[12px] font-bold border transition ${showLeaderboard ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' : 'bg-white/5 border-white/5 text-gray-500 hover:text-white'}`}>🏆</button>
          <button onClick={() => setShareOpen(true)} className="w-9 h-9 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center text-gray-500 hover:text-sky-400 transition">
            <FiShare2 size={14} />
          </button>
          <button onClick={toggleFullscreen} className="w-9 h-9 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center text-gray-500 hover:text-white transition">
            {fullscreen ? <FiMinimize size={14} /> : <FiMaximize size={14} />}
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden relative">
        {/* QR Sidebar */}
        <AnimatePresence>
          {showQR && (
            <motion.div initial={{ width: 0, opacity: 0 }} animate={{ width: 240, opacity: 1 }} exit={{ width: 0, opacity: 0 }}
              className="flex-shrink-0 border-r border-white/5 bg-[#080c14] flex flex-col items-center justify-center p-6 gap-4 overflow-hidden">
              <p className="text-xs text-gray-500 uppercase tracking-widest font-bold text-center">Scan to join</p>
              <div className="bg-white p-3 rounded-2xl shadow-xl">
                <QRCodeSVG value={pollUrl} size={150} level="H" fgColor="#050810" />
              </div>
              <p className="text-xs text-gray-600 font-mono text-center break-all">{poll.pollCode}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0">
          <AnimatePresence mode="wait">
            {!showLeaderboard ? (
              <motion.div key={`q-${currentQ}`} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}
                className="flex-1 flex flex-col items-center justify-center px-8 lg:px-16 py-10">
                {/* Question Header */}
                <div className="w-full max-w-4xl mb-10 text-center">
                  <div className="flex items-center justify-center gap-2 mb-4">
                    {questions.map((_, i) => (
                      <button key={i} onClick={() => setCurrentQ(i)}
                        className={`h-1.5 rounded-full transition-all ${i === currentQ ? 'w-8 bg-sky-400' : i < currentQ ? 'w-3 bg-sky-500/40' : 'w-3 bg-white/10'}`} />
                    ))}
                  </div>
                  <p className="text-sky-400 text-[12px] uppercase tracking-[0.25em] font-bold mb-3">
                    Question {currentQ + 1} of {questions.length}
                  </p>
                  <h2 className="text-3xl lg:text-5xl font-black text-white tracking-tight leading-tight max-w-3xl mx-auto">
                    {questions[currentQ]?.question}
                  </h2>
                  {questions[currentQ]?.imageUrl && (
                    <img src={questions[currentQ].imageUrl} alt="" className="mt-6 max-h-40 rounded-2xl mx-auto object-cover border border-white/10" onError={e => e.target.style.display='none'} />
                  )}
                </div>

                {/* Chart */}
                {total === 0 ? (
                  <div className="flex flex-col items-center gap-4 text-center">
                    <div className="w-16 h-16 rounded-2xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-3xl animate-pulse">📊</div>
                    <p className="text-gray-400 font-medium">Waiting for responses...</p>
                    <p className="text-gray-600 text-sm">Live results will appear here as participants vote.</p>
                  </div>
                ) : (
                  <div className="w-full max-w-4xl space-y-4">
                    {chartData.map((item, idx) => {
                      const pct = Math.round((item.value / maxVotes) * 100);
                      const isWinner = item.value === maxVotes && item.value > 0;
                      return (
                        <motion.div key={idx} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.08 }}
                          className={`flex items-center gap-6 p-5 rounded-2xl border transition-all ${isWinner ? 'border-sky-500/30 bg-sky-500/5' : 'border-white/5 bg-white/[0.02]'}`}>
                          <div className="w-10 h-10 rounded-xl flex items-center justify-center text-base font-black flex-shrink-0"
                            style={{ background: `${CHART_COLORS[idx]}20`, color: CHART_COLORS[idx] }}>
                            {String.fromCharCode(65 + idx)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-[15px] font-semibold text-white truncate mr-4">{item.name}</span>
                              <span className="text-2xl font-black flex-shrink-0" style={{ color: CHART_COLORS[idx] }}>{item.value}</span>
                            </div>
                            <div className="h-3 bg-white/5 rounded-full overflow-hidden">
                              <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, ease: 'easeOut' }}
                                className="h-full rounded-full" style={{ background: CHART_COLORS[idx] }} />
                            </div>
                          </div>
                          <div className="text-right flex-shrink-0 w-12">
                            <span className="text-lg font-bold text-gray-400">{pct}%</span>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}

                {/* Reactions row */}
                {Object.keys(reactions).length > 0 && (
                  <div className="mt-8 flex items-center gap-4 justify-center">
                    <p className="text-xs text-gray-600 uppercase tracking-widest">Reactions</p>
                    {REACTIONS.map(r => reactions[r.key] ? (
                      <div key={r.key} className="flex items-center gap-1.5">
                        <span className="text-2xl">{r.emoji}</span>
                        <span className="text-gray-400 font-bold text-sm">{reactions[r.key]}</span>
                      </div>
                    ) : null)}
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div key="leaderboard" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                className="flex-1 flex flex-col items-center justify-center px-8 py-10">
                <div className="w-full max-w-2xl">
                  <div className="flex items-center gap-3 mb-8 justify-center">
                    <span className="text-4xl">🏆</span>
                    <h2 className="text-3xl font-black text-white">Live Leaderboard</h2>
                  </div>
                  <Leaderboard leaderboard={leaderboard} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Bottom Nav */}
      <div className="flex items-center justify-between px-6 py-4 border-t border-white/5 bg-[#080c14]/80 backdrop-blur-xl">
        <button onClick={prevQ} disabled={currentQ === 0}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/5 border border-white/5 text-gray-400 hover:text-white disabled:opacity-30 transition font-semibold text-sm">
          <FiArrowLeft size={14} /> Previous
        </button>
        <div className="flex items-center gap-2 text-xs text-gray-600">
          <span>←→ navigate</span><span className="opacity-30">·</span>
          <span>L leaderboard</span><span className="opacity-30">·</span>
          <span>Q QR code</span><span className="opacity-30">·</span>
          <span>F fullscreen</span>
        </div>
        <button onClick={nextQ} disabled={currentQ === questions.length - 1}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400 hover:bg-sky-500/20 disabled:opacity-30 transition font-semibold text-sm">
          Next <FiArrowRight size={14} />
        </button>
      </div>
    </div>
  );
};

export default PresentationPage;
