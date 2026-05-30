import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchPollById, updatePoll } from '../pollSlice';
import { motion, AnimatePresence } from 'framer-motion';
import { FiArrowLeft, FiPlus, FiTrash2, FiCalendar, FiImage, FiTag, FiClock, FiCheckCircle, FiLock, FiUsers, FiShield, FiZap } from 'react-icons/fi';
import toast from 'react-hot-toast';
import Spinner from '../../../components/ui/Spinner';

const Toggle = ({ label, desc, value, onClick, icon: Icon }) => (
  <div onClick={onClick} className={`flex items-center justify-between p-4 rounded-xl border cursor-pointer transition-all duration-200 ${value ? 'border-sky-500/30 bg-sky-500/[0.04]' : 'border-white/5 bg-[#151515] hover:bg-[#1a1a1a]'}`}>
    <div className="flex items-center gap-3">
      {Icon && <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-[13px] ${value ? 'bg-sky-500/15 text-sky-400' : 'bg-white/5 text-gray-500'}`}><Icon /></div>}
      <div>
        <p className={`text-[13px] font-semibold ${value ? 'text-gray-200' : 'text-gray-500'}`}>{label}</p>
        <p className="text-[11px] text-gray-600 mt-0.5">{desc}</p>
      </div>
    </div>
    <button type="button" className={`relative w-10 h-[22px] rounded-full transition-colors duration-200 flex-shrink-0 ${value ? 'bg-sky-500' : 'bg-[#333]'}`}>
      <div className={`absolute top-[3px] w-4 h-4 bg-white rounded-full shadow transition-all duration-200 ${value ? 'left-[22px]' : 'left-[3px]'}`} />
    </button>
  </div>
);

const EditPollPage = () => {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading } = useSelector((s) => s.polls);
  const [form, setForm] = useState(null);

  useEffect(() => {
    dispatch(fetchPollById(id)).then((res) => {
      if (fetchPollById.fulfilled.match(res)) {
        const p = res.payload.poll;
        setForm({
          title: p.title,
          description: p.description || '',
          isAnonymous: p.isAnonymous,
          requiresAuth: p.requiresAuth,
          isQuiz: p.isQuiz,
          cheatProtection: p.cheatProtection || false,
          reactionEnabled: p.reactionEnabled || false,
          tags: (p.tags || []).join(', '),
          timeLimitSystem: p.timeLimitSystem || 'none',
          timerDuration: p.timerDuration || '',
          expiresAt: p.expiresAt ? p.expiresAt.slice(0, 16) : '',
          scheduledAt: p.scheduledAt ? p.scheduledAt.slice(0, 16) : '',
          questions: p.questions.map(q => ({
            question: q.question,
            options: q.options,
            required: q.required,
            correctOption: q.correctOption ?? null,
            imageUrl: q.imageUrl || '',
          })),
        });
      }
    });
  }, [id, dispatch]);

  if (!form) return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;

  const uf = (key, val) => setForm(f => ({ ...f, [key]: val }));
  const uq = (i, key, val) => { const qs = [...form.questions]; qs[i] = { ...qs[i], [key]: val }; uf('questions', qs); };
  const uo = (qi, oi, val) => { const qs = [...form.questions]; const opts = [...qs[qi].options]; opts[oi] = val; qs[qi] = { ...qs[qi], options: opts }; uf('questions', qs); };
  const addOpt = (qi) => uq(qi, 'options', [...form.questions[qi].options, '']);
  const rmOpt = (qi, oi) => uq(qi, 'options', form.questions[qi].options.filter((_, i) => i !== oi));
  const addQ = () => uf('questions', [...form.questions, { question: '', options: ['', ''], required: true, correctOption: null, imageUrl: '' }]);
  const rmQ = (i) => uf('questions', form.questions.filter((_, idx) => idx !== i));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      expiresAt: form.timeLimitSystem === 'expiry' && form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
      timerDuration: form.timeLimitSystem === 'timer' && form.timerDuration ? Number(form.timerDuration) : null,
      scheduledAt: form.scheduledAt ? new Date(form.scheduledAt).toISOString() : null,
      tags: form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
      questions: form.questions.map(q => ({ ...q, options: q.options.filter(Boolean) })),
    };
    const res = await dispatch(updatePoll({ id, data: payload }));
    if (updatePoll.fulfilled.match(res)) { toast.success('Poll updated!'); navigate('/dashboard'); }
    else toast.error(res.payload || 'Update failed');
  };

  return (
    <form onSubmit={handleSubmit} className="min-h-screen bg-[#0f0f0f] text-white">
      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
        <div className="absolute top-[-100px] left-1/4 w-[600px] h-[300px] bg-sky-500/[0.03] blur-[120px]" />
      </div>

      {/* Header */}
      <div className="sticky top-0 z-40 bg-[#121212]/80 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => navigate('/dashboard')} className="w-8 h-8 rounded-lg bg-white/5 border border-white/5 flex items-center justify-center text-gray-500 hover:text-white transition-all">
              <FiArrowLeft size={13} />
            </button>
            <div className="h-4 w-px bg-white/10" />
            <span className="text-[13px] font-semibold text-gray-200">Edit Poll</span>
          </div>
          <button type="submit" disabled={loading} className="px-5 py-2 rounded-lg bg-sky-500 hover:bg-sky-600 text-[13px] font-bold text-white shadow-lg shadow-sky-500/20 transition-all disabled:opacity-50">
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-12">
        <div className="flex flex-col lg:flex-row gap-8">
          <div className="flex-1 space-y-6">
            {/* Details */}
            <div className="bg-[#151515] border border-white/5 rounded-2xl overflow-hidden">
              <div className="px-6 py-5 border-b border-white/5"><h2 className="text-[15px] font-bold text-gray-200">Poll Details</h2></div>
              <div className="p-6 space-y-5">
                <div>
                  <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block mb-1.5">Title <span className="text-sky-500">*</span></label>
                  <input value={form.title} onChange={e => uf('title', e.target.value)} className="w-full px-4 py-3 rounded-xl bg-[#0a0a0a] border border-white/5 focus:border-sky-500/50 outline-none text-[14px] text-gray-200 placeholder:text-gray-700 transition-all" />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block mb-1.5">Description</label>
                  <textarea value={form.description} onChange={e => uf('description', e.target.value)} rows={3} className="w-full px-4 py-3 rounded-xl bg-[#0a0a0a] border border-white/5 focus:border-sky-500/50 outline-none text-[14px] text-gray-200 placeholder:text-gray-700 resize-none transition-all" />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block mb-1.5">Tags</label>
                  <div className="relative">
                    <FiTag className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-600 text-[13px] pointer-events-none" />
                    <input value={form.tags} onChange={e => uf('tags', e.target.value)} placeholder="education, quiz" className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#0a0a0a] border border-white/5 focus:border-sky-500/50 outline-none text-[14px] text-gray-200 placeholder:text-gray-700 transition-all" />
                  </div>
                </div>
                {/* Time system */}
                <div>
                  <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block mb-1.5">Time Limit</label>
                  <div className="grid grid-cols-3 gap-2">
                    {['none', 'expiry', 'timer'].map(sys => (
                      <button key={sys} type="button" onClick={() => uf('timeLimitSystem', sys)}
                        className={`py-2 px-3 rounded-xl border text-[13px] font-medium transition-all ${form.timeLimitSystem === sys ? 'border-sky-500/50 bg-sky-500/10 text-sky-400' : 'border-white/5 bg-[#1a1a1a] text-gray-500 hover:bg-white/5'}`}>
                        {sys === 'none' ? 'None' : sys === 'expiry' ? 'Auto Expiry' : 'Timer'}
                      </button>
                    ))}
                  </div>
                </div>
                <AnimatePresence>
                  {form.timeLimitSystem === 'expiry' && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                      <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block mb-1.5">Expiry Date & Time</label>
                      <input type="datetime-local" value={form.expiresAt} onChange={e => uf('expiresAt', e.target.value)} className="w-full px-4 py-3 rounded-xl bg-[#0a0a0a] border border-white/5 focus:border-sky-500/50 outline-none text-[14px] text-gray-400 transition-all [color-scheme:dark]" />
                    </motion.div>
                  )}
                  {form.timeLimitSystem === 'timer' && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                      <label className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block mb-1.5">Duration (Minutes)</label>
                      <input type="number" min="1" max="1440" value={form.timerDuration} onChange={e => uf('timerDuration', e.target.value)} className="w-full px-4 py-3 rounded-xl bg-[#0a0a0a] border border-white/5 focus:border-sky-500/50 outline-none text-[14px] text-gray-200 transition-all" />
                    </motion.div>
                  )}
                </AnimatePresence>
                {/* Schedule */}
                <div className="bg-[#0d1117] border border-sky-500/10 rounded-xl p-4 space-y-2">
                  <div className="flex items-center gap-2"><FiCalendar className="text-sky-400 text-sm" /><span className="text-[12px] font-bold text-sky-300">Schedule Activation</span></div>
                  <input type="datetime-local" value={form.scheduledAt} onChange={e => uf('scheduledAt', e.target.value)} className="w-full px-4 py-3 rounded-xl bg-[#0a0a0a] border border-sky-500/20 focus:border-sky-500/50 outline-none text-[14px] text-gray-400 transition-all [color-scheme:dark]" />
                  {form.scheduledAt && new Date(form.scheduledAt) > new Date() && (
                    <p className="text-[11px] text-sky-400 flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />Will activate at scheduled time</p>
                  )}
                </div>
              </div>
            </div>

            {/* Questions */}
            <div className="space-y-4">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-[15px] font-bold text-gray-200">Questions</h2>
                <span className="text-[11px] text-gray-600">{form.questions.length} question(s)</span>
              </div>
              <AnimatePresence mode="popLayout">
                {form.questions.map((q, qi) => (
                  <motion.div key={qi} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    className="bg-[#151515] border border-white/5 rounded-2xl overflow-hidden">
                    <div className="px-5 py-3 border-b border-white/5 bg-[#1a1a1a]/50 flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <div className="w-5 h-5 rounded bg-sky-500/10 flex items-center justify-center"><span className="text-[10px] font-bold text-sky-500">{qi + 1}</span></div>
                        <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">Question</span>
                      </div>
                      {form.questions.length > 1 && (
                        <button type="button" onClick={() => rmQ(qi)} className="w-7 h-7 rounded-lg hover:bg-red-500/10 flex items-center justify-center text-gray-600 hover:text-red-400 transition-all"><FiTrash2 size={13} /></button>
                      )}
                    </div>
                    <div className="p-5 space-y-4">
                      <input value={q.question} onChange={e => uq(qi, 'question', e.target.value)} placeholder="Question text..." className="w-full px-4 py-3 rounded-xl bg-[#0a0a0a] border border-white/5 focus:border-sky-500/40 outline-none text-[14px] text-gray-200 placeholder:text-gray-700 transition-all" />
                      <div className="flex items-center gap-2">
                        <FiImage className="text-gray-600 text-sm flex-shrink-0" />
                        <input value={q.imageUrl || ''} onChange={e => uq(qi, 'imageUrl', e.target.value)} placeholder="Image URL (optional)" className="flex-1 px-3 py-2 rounded-lg bg-[#0a0a0a] border border-white/5 focus:border-sky-500/30 outline-none text-[12px] text-gray-400 placeholder:text-gray-700 transition-all" />
                      </div>
                      {q.imageUrl && <img src={q.imageUrl} alt="" className="rounded-lg overflow-hidden border border-white/5 max-h-32 object-cover" onError={e => e.target.style.display='none'} />}
                      <div className="space-y-2">
                        {q.options.map((opt, oi) => (
                          <div key={oi} className="flex gap-2">
                            <div className="w-9 h-9 rounded-xl bg-[#0a0a0a] border border-white/5 flex items-center justify-center text-[10px] font-bold text-gray-600 flex-shrink-0">{String.fromCharCode(65 + oi)}</div>
                            <input value={opt} onChange={e => uo(qi, oi, e.target.value)} placeholder={`Option ${oi + 1}`}
                              className={`flex-1 px-4 py-2 rounded-xl bg-[#0a0a0a] border outline-none text-[13px] transition-all text-gray-200 placeholder:text-gray-700 ${form.isQuiz && q.correctOption === oi ? 'border-sky-500/50 ring-1 ring-sky-500/20' : 'border-white/5 focus:border-sky-500/40'}`} />
                            {form.isQuiz && (
                              <button type="button" onClick={() => uq(qi, 'correctOption', oi)}
                                className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${q.correctOption === oi ? 'bg-sky-500 text-white' : 'bg-white/5 text-gray-600 hover:text-gray-400'}`}>
                                <FiCheckCircle size={14} />
                              </button>
                            )}
                            {q.options.length > 2 && (
                              <button type="button" onClick={() => rmOpt(qi, oi)} className="text-gray-700 hover:text-red-400 px-1 transition-colors"><FiTrash2 size={12} /></button>
                            )}
                          </div>
                        ))}
                        <button type="button" onClick={() => addOpt(qi)} className="text-[11px] text-sky-400 font-bold uppercase tracking-wider mt-3 ml-11 flex items-center gap-1.5 hover:text-sky-300 transition-all">
                          <FiPlus size={12} /> Add Option
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              <button type="button" onClick={addQ} className="w-full py-4 border border-dashed border-white/10 rounded-2xl text-gray-600 hover:text-sky-400 hover:bg-sky-500/[0.02] hover:border-sky-500/20 transition-all text-sm font-semibold">
                + Add Another Question
              </button>
            </div>
          </div>

          {/* Sidebar */}
          <aside className="w-full lg:w-[280px] space-y-4">
            <div className="bg-[#151515] border border-white/5 rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-white/5"><h3 className="text-[13px] font-bold text-gray-300">Settings</h3></div>
              <div className="p-4 space-y-3">
                <Toggle label="Anonymous" desc="Hide respondent identity" value={form.isAnonymous} onClick={() => uf('isAnonymous', !form.isAnonymous)} icon={FiUsers} />
                <Toggle label="Quiz Mode" desc="Enable scoring" value={form.isQuiz} onClick={() => uf('isQuiz', !form.isQuiz)} icon={FiCheckCircle} />
                <AnimatePresence>
                  {form.isQuiz && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                      <Toggle label="Anti-Cheat" desc="Auto-submit on tab leave" value={form.cheatProtection} onClick={() => uf('cheatProtection', !form.cheatProtection)} icon={FiLock} />
                    </motion.div>
                  )}
                </AnimatePresence>
                <Toggle label="Restrict" desc="Login required" value={form.requiresAuth} onClick={() => uf('requiresAuth', !form.requiresAuth)} icon={FiShield} />
                <Toggle label="Reactions" desc="Allow mood voting" value={form.reactionEnabled} onClick={() => uf('reactionEnabled', !form.reactionEnabled)} icon={FiZap} />
              </div>
            </div>
          </aside>
        </div>
      </div>
    </form>
  );
};

export default EditPollPage;
