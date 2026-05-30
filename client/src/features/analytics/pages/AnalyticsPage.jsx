import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid, AreaChart, Area,
} from 'recharts';
import {
  FiArrowLeft, FiUsers, FiRefreshCw, FiMonitor, FiShare2,
  FiDownload, FiClock, FiAward, FiTrendingUp, FiBarChart2, FiActivity,
} from 'react-icons/fi';
import api from '../../../services/api';
import { connectSocket, getSocket } from '../../../socket/socket';
import { SOCKET_EVENTS } from '../../../utils/constants';
import { CHART_COLORS, buildPollUrl, formatSecondsToTime } from '../../../utils/helpers';
import Spinner from '../../../components/ui/Spinner';
import ShareModal from '../../../components/ui/ShareModal';
import Leaderboard from '../../../components/ui/Leaderboard';
import toast from 'react-hot-toast';

const StatCard = ({ icon, label, value, sub, color = 'text-sky-400', bg = 'from-sky-500/10' }) => (
  <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
    className={`bg-gradient-to-br ${bg} to-transparent border border-white/[0.06] rounded-2xl p-5`}>
    <div className="flex items-start justify-between mb-3">
      <p className="text-[12px] text-[#6b6b6b] font-medium uppercase tracking-wide">{label}</p>
      <div className={`w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center ${color}`}>{icon}</div>
    </div>
    <p className={`text-3xl font-black ${color}`}>{value}</p>
    {sub && <p className="text-[11px] text-[#555] mt-1">{sub}</p>}
  </motion.div>
);

const AnalyticsPage = () => {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [participants, setParticipants] = useState(0);
  const [activeTimerEnd, setActiveTimerEnd] = useState(null);
  const [timeLeft, setTimeLeft] = useState(null);
  const [activeTab, setActiveTab] = useState('charts');
  const [shareOpen, setShareOpen] = useState(false);

  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      const analyticsRes = await api.get(`/analytics/${id}`);
      setData(analyticsRes.data);

      if (analyticsRes.data.poll?.isQuiz) {
        try {
          const lbRes = await api.get(`/analytics/${id}/leaderboard`);
          setLeaderboard(lbRes.data.leaderboard || []);
        } catch {}
      }

      const p = analyticsRes.data.poll;
      if (p?.timeLimitSystem === 'timer' && p.timerEndTime) {
        const end = new Date(p.timerEndTime);
        if (end > new Date()) setActiveTimerEnd(end);
      } else if (p?.timeLimitSystem === 'expiry' && p.expiresAt) {
        const end = new Date(p.expiresAt);
        if (end > new Date()) setActiveTimerEnd(end);
      }
    } catch {
      toast.error('Failed to load analytics');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchAnalytics(); }, [fetchAnalytics]);

  useEffect(() => {
    const socket = connectSocket();
    socket.emit(SOCKET_EVENTS.JOIN_POLL, id);
    socket.emit('join_analytics', id);
    socket.on(SOCKET_EVENTS.ANALYTICS_UPDATE, (updated) => {
      setData((prev) => prev ? { ...prev, stats: updated } : prev);
    });
    socket.on(SOCKET_EVENTS.PARTICIPANT_COUNT, ({ count }) => setParticipants(count));
    socket.on(SOCKET_EVENTS.LEADERBOARD_UPDATE, ({ leaderboard: lb }) => setLeaderboard(lb || []));
    socket.on(SOCKET_EVENTS.TIMER_STARTED, ({ endTime }) => {
      const end = new Date(endTime);
      if (end > new Date()) setActiveTimerEnd(end);
    });
    return () => {
      socket.emit(SOCKET_EVENTS.LEAVE_POLL, id);
      socket.off(SOCKET_EVENTS.ANALYTICS_UPDATE);
      socket.off(SOCKET_EVENTS.PARTICIPANT_COUNT);
      socket.off(SOCKET_EVENTS.LEADERBOARD_UPDATE);
      socket.off(SOCKET_EVENTS.TIMER_STARTED);
    };
  }, [id]);

  useEffect(() => {
    if (!activeTimerEnd) return;
    const interval = setInterval(() => {
      const remaining = Math.floor((activeTimerEnd - new Date()) / 1000);
      if (remaining <= 0) { clearInterval(interval); setTimeLeft(null); setActiveTimerEnd(null); }
      else setTimeLeft(remaining);
    }, 1000);
    return () => clearInterval(interval);
  }, [activeTimerEnd]);

  const startTimer = () => {
    const socket = getSocket();
    if (socket) { socket.emit(SOCKET_EVENTS.START_TIMER, { pollId: id }); toast.success('Timer started!'); }
  };

  const handleExportCSV = () => {
    if (!data?.stats) return;
    const { poll, stats } = data;
    let csv = 'Question,Option,Vote Count,Percentage\n';
    stats.questionStats.forEach((qs) => {
      Object.entries(qs.optionCounts || {}).forEach(([opt, count]) => {
        const pct = qs.optionPercentages?.[opt] ?? 0;
        csv += `"${qs.questionText}","${opt}",${count},${pct}%\n`;
      });
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `poll_${poll.pollCode}.csv`;
    a.click();
    toast.success('Exported!');
  };

  if (loading) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  if (!data) return <div className="text-center py-20 text-gray-400">No analytics data available.</div>;

  const { poll, stats } = data;
  const isQuiz = poll?.isQuiz;
  const tabs = ['charts', ...(isQuiz ? ['leaderboard'] : []), 'trends', 'respondents'];

  return (
    <div className="max-w-6xl mx-auto pb-12">
      {shareOpen && <ShareModal pollCode={poll.pollCode} pollTitle={poll.title} onClose={() => setShareOpen(false)} />}

      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center gap-4 mb-8">
        <Link to="/dashboard" className="text-gray-400 hover:text-white p-2 rounded-xl hover:bg-white/5 transition-all flex-shrink-0"><FiArrowLeft size={20} /></Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold text-[#f5f5f5] truncate">{poll?.title}</h1>
          <p className="text-[#6b6b6b] text-sm mt-0.5">Live Analytics Dashboard</p>
        </div>
        <div className="flex gap-2 flex-wrap w-full md:w-auto">
          {timeLeft !== null && (
            <div className="flex items-center gap-2 px-4 py-2 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl font-mono font-bold text-[13px] animate-pulse">
              ⏱ {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}
            </div>
          )}
          {!timeLeft && poll?.timeLimitSystem === 'timer' && (
            <button onClick={startTimer} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400 hover:bg-sky-500/20 transition font-medium text-[13px]">
              <FiClock /> Start Timer
            </button>
          )}
          <button onClick={fetchAnalytics} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1a1a1a] border border-white/[0.06] text-[#a3a3a3] hover:text-white hover:bg-white/5 transition font-medium text-[13px]"><FiRefreshCw /> Refresh</button>
          <button onClick={handleExportCSV} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1a1a1a] border border-white/[0.06] text-[#a3a3a3] hover:text-white hover:bg-white/5 transition font-medium text-[13px]"><FiDownload /> Export</button>
          <Link to={`/polls/${id}/present`} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1a1a1a] border border-white/[0.06] text-[#a3a3a3] hover:text-white hover:bg-white/5 transition font-medium text-[13px]"><FiMonitor /> Present</Link>
          <button onClick={() => setShareOpen(true)} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400 hover:bg-sky-500/20 transition font-medium text-[13px]"><FiShare2 /> Share</button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={<FiBarChart2 size={14} />} label="Total Responses" value={stats?.totalResponses ?? 0} color="text-sky-400" bg="from-sky-500/10" />
        <StatCard icon={<FiUsers size={14} />} label="Live Participants" value={participants} color="text-emerald-400" bg="from-emerald-500/10" />
        <StatCard icon={<FiActivity size={14} />} label="Completion Rate" value={`${stats?.completionRate ?? 0}%`} color="text-amber-400" bg="from-amber-500/10" />
        <StatCard icon={<FiClock size={14} />} label="Avg Time Taken" value={formatSecondsToTime(stats?.avgTimeTaken)} color="text-violet-400" bg="from-violet-500/10" />
      </div>

      {/* Extended Analytics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={<FiTrendingUp size={14} />} label="Unique Respondents" value={stats?.uniqueRespondents ?? 0} color="text-cyan-400" bg="from-cyan-500/10" />
        <StatCard icon={<FiAward size={14} />} label="Peak Hour" value={stats?.peakHour ?? '—'} color="text-orange-400" bg="from-orange-500/10" sub="highest traffic" />
        <div className="bg-gradient-to-br from-rose-500/10 to-transparent border border-white/[0.06] rounded-2xl p-5">
          <p className="text-[12px] text-[#6b6b6b] font-medium uppercase tracking-wide mb-3">Reactions</p>
          {Object.keys(stats?.reactions || {}).length > 0 ? (
            <div className="flex gap-2 flex-wrap">
              {Object.entries(stats.reactions).map(([k, v]) => (
                <span key={k} className="text-lg" title={`${k}: ${v}`}>{
                  k === 'love' ? '❤️' : k === 'like' ? '👍' : k === 'neutral' ? '😐' : k === 'dislike' ? '👎' : '🤔'
                } <span className="text-xs text-gray-400">{v}</span></span>
              ))}
            </div>
          ) : <p className="text-[#555] text-sm">No reactions yet</p>}
        </div>
        <div className="bg-gradient-to-br from-indigo-500/10 to-transparent border border-white/[0.06] rounded-2xl p-5">
          <p className="text-[12px] text-[#6b6b6b] font-medium uppercase tracking-wide mb-3">Poll Code</p>
          <p className="text-2xl font-black text-indigo-400 tracking-widest">{poll?.pollCode}</p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-1 p-1 bg-[#111] rounded-xl border border-white/5 mb-6 overflow-x-auto">
        {tabs.map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-5 py-2.5 rounded-lg text-[13px] font-semibold capitalize transition-all whitespace-nowrap ${
              activeTab === tab ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/20' : 'text-[#707070] hover:text-gray-300'
            }`}>
            {tab === 'leaderboard' ? '🏆 Leaderboard' : tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        {activeTab === 'charts' && (
          <motion.div key="charts" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
            {(!stats?.questionStats || stats.questionStats.length === 0) ? (
              <div className="bg-[#1a1a1a] border border-white/10 rounded-2xl p-16 text-center">
                <p className="text-xl font-bold mb-2 text-[#f5f5f5]">No responses yet</p>
                <p className="text-sm text-[#6b6b6b]">Share the poll link and watch results appear in real-time.</p>
              </div>
            ) : stats.questionStats.map((qs, i) => {
              const chartData = Object.entries(qs.optionCounts || {}).map(([name, value]) => ({ name, value }));
              return (
                <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                  className="bg-[#1a1a1a] border border-white/10 rounded-2xl p-6">
                  <div className="flex items-start justify-between mb-6 flex-wrap gap-2">
                    <div>
                      <p className="text-xs text-[#6b6b6b] font-semibold uppercase tracking-wide mb-1">Question {i + 1}</p>
                      <h3 className="text-lg font-semibold text-[#f5f5f5]">{qs.questionText}</h3>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-[#6b6b6b]">
                      <span className="text-emerald-400 font-medium">{qs.totalAnswered} answered</span>
                      <span>{qs.skipped} skipped</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div>
                      <p className="text-xs text-[#6b6b6b] uppercase tracking-wide mb-3">Vote Count</p>
                      <ResponsiveContainer width="100%" height={200}>
                        <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                          <XAxis dataKey="name" tick={{ fill: '#6b6b6b', fontSize: 12 }} />
                          <YAxis tick={{ fill: '#6b6b6b', fontSize: 12 }} allowDecimals={false} />
                          <Tooltip contentStyle={{ background: '#1a1a1a', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 10, color: '#fff' }} />
                          <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                            {chartData.map((_, ci) => <Cell key={ci} fill={CHART_COLORS[ci % CHART_COLORS.length]} />)}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    <div>
                      <p className="text-xs text-[#6b6b6b] uppercase tracking-wide mb-3">Distribution</p>
                      <ResponsiveContainer width="100%" height={200}>
                        <PieChart>
                          <Pie data={chartData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                            {chartData.map((_, ci) => <Cell key={ci} fill={CHART_COLORS[ci % CHART_COLORS.length]} />)}
                          </Pie>
                          <Tooltip contentStyle={{ background: '#1a1a1a', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 10, color: '#fff' }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                  <div className="mt-6 space-y-2">
                    {Object.entries(qs.optionCounts || {}).map(([opt, count], oi) => {
                      const pct = qs.optionPercentages?.[opt] ?? 0;
                      return (
                        <div key={oi} className="flex items-center gap-3">
                          <span className="text-sm text-[#f5f5f5] w-32 truncate">{opt}</span>
                          <div className="flex-1 bg-white/5 rounded-full h-2 overflow-hidden">
                            <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, delay: i * 0.1 + oi * 0.05 }}
                              className="h-full rounded-full" style={{ background: CHART_COLORS[oi % CHART_COLORS.length] }} />
                          </div>
                          <span className="text-sm font-semibold text-[#f5f5f5] w-10 text-right">{pct}%</span>
                          <span className="text-xs text-[#6b6b6b] w-8 text-right">{count}</span>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        )}

        {activeTab === 'leaderboard' && (
          <motion.div key="leaderboard" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="bg-[#1a1a1a] border border-white/10 rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 flex items-center justify-center text-xl">🏆</div>
                <div>
                  <h2 className="text-lg font-bold text-white">Live Leaderboard</h2>
                  <p className="text-[12px] text-gray-500">Updates in real-time as submissions arrive</p>
                </div>
              </div>
              <Leaderboard leaderboard={leaderboard} />
            </div>

            {/* Score Distribution */}
            {stats?.scoreDist?.length > 0 && (
              <div className="bg-[#1a1a1a] border border-white/10 rounded-2xl p-6 mt-6">
                <h3 className="text-sm font-bold text-gray-300 uppercase tracking-wide mb-4">Score Distribution</h3>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={stats.scoreDist} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                    <XAxis dataKey="range" tick={{ fill: '#6b6b6b', fontSize: 11 }} />
                    <YAxis tick={{ fill: '#6b6b6b', fontSize: 12 }} allowDecimals={false} />
                    <Tooltip contentStyle={{ background: '#1a1a1a', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 10, color: '#fff' }} />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]} fill="#f59e0b" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </motion.div>
        )}

        {activeTab === 'trends' && (
          <motion.div key="trends" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="bg-[#1a1a1a] border border-white/10 rounded-2xl p-6">
              <h3 className="text-sm font-bold text-gray-300 uppercase tracking-wide mb-4">Response Volume Over Time</h3>
              {stats?.timeSeries?.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={stats.timeSeries} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="label" tick={{ fill: '#6b6b6b', fontSize: 11 }} />
                    <YAxis tick={{ fill: '#6b6b6b', fontSize: 12 }} allowDecimals={false} />
                    <Tooltip contentStyle={{ background: '#1a1a1a', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 10, color: '#fff' }} />
                    <Area type="monotone" dataKey="count" stroke="#0ea5e9" fill="url(#colorCount)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              ) : <p className="text-[#6b6b6b] text-sm text-center py-12">No time-series data yet. Responses will appear here.</p>}
            </div>
          </motion.div>
        )}

        {activeTab === 'respondents' && (
          <motion.div key="respondents" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="bg-[#1a1a1a] border border-white/10 rounded-2xl p-6">
              <h3 className="text-sm font-bold text-gray-300 uppercase tracking-wide mb-4">Individual Respondents</h3>
              <p className="text-[#6b6b6b] text-sm">Respondent data visible in the exported CSV. Use the Export button to download all responses.</p>
              <button onClick={handleExportCSV} className="mt-4 flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400 hover:bg-sky-500/20 transition font-medium text-sm">
                <FiDownload /> Download CSV
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AnalyticsPage;
