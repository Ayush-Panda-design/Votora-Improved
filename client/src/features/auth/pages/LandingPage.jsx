import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import {
  FiArrowRight, FiBarChart2, FiShare2, FiUsers, FiZap,
  FiShield, FiClock, FiCheckCircle, FiStar, FiMenu, FiX,
  FiCalendar, FiAward,
} from 'react-icons/fi';
import { HiOutlineSparkles } from 'react-icons/hi2';
import Logo from '../../../components/ui/Logo';
import { useSelector } from 'react-redux';

const features = [
  { icon: <FiZap />, title: 'Realtime Polling', desc: 'Votes appear live across every connected device via WebSockets.', color: 'text-sky-400', bg: 'from-sky-500/10' },
  { icon: <FiCalendar />, title: 'Scheduled Polls', desc: 'Set a future date and time. The poll activates automatically — no manual action needed.', color: 'text-amber-400', bg: 'from-amber-500/10' },
  { icon: <FiAward />, title: 'Live Leaderboard', desc: 'Real-time ranked scoreboard for quiz mode. Encourages competition and displays scores after every submission.', color: 'text-emerald-400', bg: 'from-emerald-500/10' },
  { icon: <FiBarChart2 />, title: '5+ Deep Analytics', desc: 'Completion rate, time-series, score dist, reaction counts, peak hours, drop-off rate.', color: 'text-violet-400', bg: 'from-violet-500/10' },
  { icon: <FiShare2 />, title: 'QR & One-Click Share', desc: 'Auto-generated QR codes, one-click copy, and share buttons for WhatsApp, Telegram, Twitter.', color: 'text-cyan-400', bg: 'from-cyan-500/10' },
  { icon: <FiUsers />, title: 'Anonymous Voting', desc: 'Collect honest feedback without friction — no login required by default.', color: 'text-rose-400', bg: 'from-rose-500/10' },
  { icon: <FiShield />, title: 'Anti-Cheat Mode', desc: 'Auto-submits the quiz if the participant switches tabs or leaves focus.', color: 'text-orange-400', bg: 'from-orange-500/10' },
  { icon: <FiCheckCircle />, title: 'Multimedia Questions', desc: 'Add image URLs to questions to create visual quizzes and picture-based polls.', color: 'text-teal-400', bg: 'from-teal-500/10' },
];

const stats = [
  { value: '50ms', label: 'Realtime latency' },
  { value: '∞', label: 'Poll responses' },
  { value: '100%', label: 'Open source' },
  { value: '0 ads', label: 'No tracking' },
];

const testimonials = [
  { name: 'Alex J.', role: 'Professor', text: 'The scheduled quiz feature is a game-changer. I set it up on Sunday and it goes live Monday morning automatically.' },
  { name: 'Sophia L.', role: 'Community Manager', text: 'The QR code + WhatsApp share made distributing our poll at a live event incredibly easy.' },
  { name: 'Raj M.', role: 'Startup Founder', text: 'The live leaderboard during our hackathon quiz added a whole competitive element people loved.' },
];

const LandingPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useSelector(s => s.auth);
  const [navOpen, setNavOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const cta = isAuthenticated ? '/dashboard' : '/signup';
  const ctaLabel = isAuthenticated ? 'Open Dashboard' : 'Start for Free';

  return (
    <div className="min-h-screen bg-[#080c12] text-white overflow-x-hidden">
      {/* Background */}
      <div className="fixed inset-0 -z-10 pointer-events-none">
        <div className="absolute top-[-200px] left-1/2 -translate-x-1/2 w-[900px] h-[400px] rounded-full bg-sky-500/[0.06] blur-[200px]" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[300px] bg-cyan-500/[0.04] blur-[150px]" />
        <div className="absolute inset-0 opacity-[0.025]" style={{ backgroundImage: 'linear-gradient(to right,#fff 1px,transparent 1px),linear-gradient(to bottom,#fff 1px,transparent 1px)', backgroundSize: '80px 80px' }} />
      </div>

      {/* NAV */}
      <nav className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${scrolled ? 'bg-[#080c12]/90 backdrop-blur-2xl border-b border-white/[0.04]' : ''}`}>
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Logo />
          <div className="hidden md:flex items-center gap-8">
            {['Features', 'Analytics', 'Pricing'].map(item => (
              <a key={item} href={`#${item.toLowerCase()}`} className="text-[13px] text-[#888] hover:text-white transition-colors font-medium">{item}</a>
            ))}
          </div>
          <div className="hidden md:flex items-center gap-3">
            <Link to="/login" className="text-[13px] font-semibold text-[#888] hover:text-white transition-colors px-4 py-2">Sign In</Link>
            <Link to={cta} className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-[13px] font-bold text-white shadow-lg shadow-sky-500/25 transition-all hover:shadow-sky-500/40 hover:scale-[1.02]">{ctaLabel}</Link>
          </div>
          <button onClick={() => setNavOpen(p => !p)} className="md:hidden w-9 h-9 rounded-lg bg-white/5 flex items-center justify-center text-gray-400">
            {navOpen ? <FiX /> : <FiMenu />}
          </button>
        </div>
        {navOpen && (
          <div className="md:hidden border-t border-white/5 bg-[#080c12] px-6 py-4 space-y-4">
            <Link to="/login" className="block text-sm text-gray-400">Sign In</Link>
            <Link to={cta} className="block px-5 py-2.5 rounded-xl bg-sky-500 text-sm font-bold text-white text-center">{ctaLabel}</Link>
          </div>
        )}
      </nav>

      {/* HERO */}
      <section className="pt-32 pb-24 px-6">
        <div className="max-w-5xl mx-auto text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/[0.06] bg-white/[0.03] mb-8">
            <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
            <span className="text-[12px] text-[#888] font-semibold uppercase tracking-[0.2em]">Real-time Polling Platform</span>
          </motion.div>
          <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="text-[52px] sm:text-[72px] lg:text-[88px] font-black tracking-[-0.05em] leading-[0.92] mb-8">
            <span className="text-[#f5f5f5]">Poll smarter.</span>
            <br />
            <span className="bg-gradient-to-r from-sky-400 via-cyan-300 to-sky-500 bg-clip-text text-transparent">Engage live.</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="text-[17px] text-[#6b6b6b] max-w-2xl mx-auto leading-relaxed mb-12">
            Create instant polls, schedule weekly quizzes, see live leaderboards, and share with a QR code — all in one beautifully crafted platform.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="flex items-center justify-center gap-4 flex-wrap">
            <Link to={cta} className="group flex items-center gap-3 px-8 py-4 rounded-2xl bg-sky-500 hover:bg-sky-400 text-white font-bold shadow-[0_20px_80px_rgba(14,165,233,0.3)] hover:shadow-[0_20px_80px_rgba(14,165,233,0.5)] transition-all text-[15px]">
              {ctaLabel} <FiArrowRight className="group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link to="/poll/DEMO01" className="flex items-center gap-2 px-8 py-4 rounded-2xl border border-white/[0.07] bg-white/[0.03] text-[#ccc] hover:border-white/[0.15] hover:text-white transition-all font-semibold text-[15px]">
              Try Demo Poll
            </Link>
          </motion.div>
        </div>
      </section>

      {/* STATS */}
      <section className="pb-20 px-6">
        <div className="max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
              className="bg-[#111] border border-white/[0.05] rounded-2xl p-6 text-center">
              <p className="text-[36px] font-black text-sky-400 mb-1">{s.value}</p>
              <p className="text-[13px] text-[#666]">{s.label}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/[0.06] bg-white/[0.03] mb-4">
              <HiOutlineSparkles className="text-sky-400 text-sm" />
              <span className="text-[11px] text-[#888] font-bold uppercase tracking-[0.2em]">Everything you need</span>
            </div>
            <h2 className="text-[42px] font-black tracking-tight text-[#f5f5f5] mb-4">Built for scale, simplicity & speed</h2>
            <p className="text-[#6b6b6b] text-[16px] max-w-xl mx-auto">Every feature designed with classrooms, teams and communities in mind.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {features.map((f, i) => (
              <motion.div key={f.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}
                whileHover={{ y: -4 }}
                className={`bg-gradient-to-br ${f.bg} to-transparent border border-white/[0.05] rounded-3xl p-6`}>
                <div className={`w-11 h-11 rounded-2xl bg-[#151515] border border-white/[0.05] flex items-center justify-center ${f.color} text-lg mb-5`}>{f.icon}</div>
                <h3 className="text-[15px] font-bold text-[#f5f5f5] mb-2">{f.title}</h3>
                <p className="text-[13px] text-[#6b6b6b] leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* UNIQUE FEATURE CALLOUT */}
      <section className="py-16 px-6">
        <div className="max-w-4xl mx-auto">
          <div className="relative overflow-hidden rounded-[40px] border border-amber-500/20 bg-gradient-to-br from-amber-500/10 to-transparent p-10 md:p-14 text-center">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-80 h-40 bg-amber-500/10 blur-[80px]" />
            <div className="relative">
              <span className="text-4xl">🎭</span>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-amber-500/30 bg-amber-500/10 mb-4 mt-3">
                <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider">Unique Feature</span>
              </div>
              <h3 className="text-[32px] font-black text-white mb-4">Mood Reaction System</h3>
              <p className="text-[16px] text-[#888] max-w-xl mx-auto leading-relaxed">
                Beyond just answering — let participants react to the poll itself with emoji moods (❤️ 👍 😐 👎 🤔). Creators see a live breakdown of how their audience <em>feels</em> about the content, not just what they voted for. No other polling platform tracks this sentiment layer.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-[36px] font-black text-[#f5f5f5] text-center mb-12 tracking-tight">Loved by creators & educators</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {testimonials.map((t, i) => (
              <motion.div key={t.name} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}
                className="bg-[#111] border border-white/[0.05] rounded-3xl p-7">
                <div className="flex gap-1 mb-4">{[...Array(5)].map((_, j) => <FiStar key={j} className="text-amber-400 fill-amber-400" size={13} />)}</div>
                <p className="text-[14px] text-[#bbb] leading-relaxed mb-5">"{t.text}"</p>
                <div>
                  <p className="text-[13px] font-bold text-[#f5f5f5]">{t.name}</p>
                  <p className="text-[12px] text-[#666]">{t.role}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6">
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          className="max-w-3xl mx-auto text-center bg-gradient-to-br from-sky-500/10 to-transparent border border-sky-500/20 rounded-[40px] p-14">
          <div className="w-16 h-16 rounded-2xl bg-sky-500/15 flex items-center justify-center text-3xl mx-auto mb-6">🚀</div>
          <h2 className="text-[40px] font-black text-white tracking-tight mb-4">Ready to go live?</h2>
          <p className="text-[#777] text-[16px] mb-10">Start creating polls, quizzes and live surveys in under 60 seconds.</p>
          <Link to={cta} className="inline-flex items-center gap-3 px-10 py-4 rounded-2xl bg-sky-500 hover:bg-sky-400 text-white font-bold shadow-[0_20px_80px_rgba(14,165,233,0.3)] transition-all text-[16px]">
            {ctaLabel} <FiArrowRight />
          </Link>
        </motion.div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-white/[0.04] py-10 px-6 text-center">
        <p className="text-[13px] text-[#444]">© {new Date().getFullYear()} Votora — Real-time polling platform. Built with ❤️</p>
      </footer>
    </div>
  );
};

export default LandingPage;
