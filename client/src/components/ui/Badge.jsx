const Badge = ({ status }) => {
  const config = {
    active:    { cls: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', label: '● Active' },
    expired:   { cls: 'bg-red-500/10 text-red-400 border-red-500/20',             label: '✕ Expired' },
    draft:     { cls: 'bg-gray-500/10 text-gray-400 border-gray-500/20',           label: '○ Draft' },
    published: { cls: 'bg-amber-500/10 text-amber-400 border-amber-500/20',        label: '★ Published' },
    scheduled: { cls: 'bg-orange-500/10 text-orange-400 border-orange-500/20',     label: '⏰ Scheduled' },
  };
  const { cls, label } = config[status] || { cls: 'bg-gray-500/10 text-gray-400 border-gray-500/20', label: status };
  return <span className={`inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wide border ${cls}`}>{label}</span>;
};

export default Badge;
