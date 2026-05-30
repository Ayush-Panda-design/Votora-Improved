import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { FiX, FiCopy, FiCheck, FiShare2, FiDownload } from 'react-icons/fi';
import { copyToClipboard, shareToWhatsApp, shareToTelegram, shareToTwitter, buildPollUrl } from '../../utils/helpers';
import toast from 'react-hot-toast';

const ShareModal = ({ pollCode, pollTitle, onClose }) => {
  const [copied, setCopied] = useState(false);
  const url = buildPollUrl(pollCode);

  const handleCopy = async () => {
    await copyToClipboard(url);
    setCopied(true);
    toast.success('Link copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadQR = () => {
    const svg = document.getElementById('qr-code-svg');
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    canvas.width = 300; canvas.height = 300;
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 300, 300);
      ctx.drawImage(img, 0, 0, 300, 300);
      const a = document.createElement('a');
      a.download = `votora-qr-${pollCode}.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
    toast.success('QR code downloaded!');
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-[#111] border border-white/10 rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-5 border-b border-white/5">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-sky-500/15 flex items-center justify-center">
                <FiShare2 className="text-sky-400 text-sm" />
              </div>
              <h2 className="text-sm font-bold text-white">Share Poll</h2>
            </div>
            <button onClick={onClose} className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-gray-400 hover:text-white transition-colors">
              <FiX className="text-xs" />
            </button>
          </div>

          <div className="p-5 space-y-5">
            {/* QR Code */}
            <div className="flex flex-col items-center gap-3">
              <div className="bg-white p-3 rounded-xl shadow-lg">
                <QRCodeSVG
                  id="qr-code-svg"
                  value={url}
                  size={160}
                  level="H"
                  includeMargin={false}
                  fgColor="#0f172a"
                />
              </div>
              <p className="text-[11px] text-gray-500 text-center">Scan to open poll instantly</p>
              <button
                onClick={downloadQR}
                className="flex items-center gap-1.5 text-[11px] text-sky-400 hover:text-sky-300 transition-colors"
              >
                <FiDownload className="text-xs" /> Download QR Code
              </button>
            </div>

            {/* URL Copy */}
            <div className="bg-[#1a1a1a] border border-white/5 rounded-xl p-3 flex items-center gap-2">
              <p className="text-[11px] text-gray-400 truncate flex-1 font-mono">{url}</p>
              <button
                onClick={handleCopy}
                className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all ${
                  copied ? 'bg-emerald-500/20 text-emerald-400' : 'bg-sky-500/20 text-sky-400 hover:bg-sky-500/30'
                }`}
              >
                {copied ? <FiCheck className="text-xs" /> : <FiCopy className="text-xs" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>

            {/* Share Buttons */}
            <div>
              <p className="text-[10px] font-bold text-gray-600 uppercase tracking-wider mb-2.5">Share via</p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => shareToWhatsApp(url, pollTitle)}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-[#1a1a1a] border border-white/5 hover:border-green-500/30 hover:bg-green-500/5 transition-all group"
                >
                  <span className="text-xl">💬</span>
                  <span className="text-[10px] text-gray-500 group-hover:text-green-400 transition-colors">WhatsApp</span>
                </button>
                <button
                  onClick={() => shareToTelegram(url, pollTitle)}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-[#1a1a1a] border border-white/5 hover:border-sky-500/30 hover:bg-sky-500/5 transition-all group"
                >
                  <span className="text-xl">✈️</span>
                  <span className="text-[10px] text-gray-500 group-hover:text-sky-400 transition-colors">Telegram</span>
                </button>
                <button
                  onClick={() => shareToTwitter(url, pollTitle)}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-[#1a1a1a] border border-white/5 hover:border-blue-500/30 hover:bg-blue-500/5 transition-all group"
                >
                  <span className="text-xl">🐦</span>
                  <span className="text-[10px] text-gray-500 group-hover:text-blue-400 transition-colors">Twitter</span>
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default ShareModal;
