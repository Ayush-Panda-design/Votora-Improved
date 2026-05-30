export const copyToClipboard = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
};

export const buildPollUrl = (pollCode) =>
  `${window.location.origin}/poll/${pollCode}`;

export const CHART_COLORS = [
  '#0ea5e9', '#22d3ee', '#10b981', '#f59e0b',
  '#f97316', '#ef4444', '#a78bfa', '#34d399',
];

export const getChartColor = (index) =>
  CHART_COLORS[index % CHART_COLORS.length];

export const isPollActive = (poll) => {
  if (!poll) return false;
  if (poll.status === 'expired') return false;
  if (poll.status === 'scheduled') return false;
  if (poll.expiresAt && new Date() > new Date(poll.expiresAt)) return false;
  return true;
};

export const getImageUrl = (path) => {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  const baseUrl = (import.meta.env.VITE_API_URL || '').replace('/api', '');
  return `${baseUrl}${path}`;
};

export const shareToWhatsApp = (url, title) => {
  window.open(`https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`, '_blank');
};

export const shareToTelegram = (url, title) => {
  window.open(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`, '_blank');
};

export const shareToTwitter = (url, title) => {
  window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`, '_blank');
};

export const formatSecondsToTime = (secs) => {
  if (!secs) return '0s';
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
};
