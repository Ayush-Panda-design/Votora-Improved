import { motion, AnimatePresence } from 'framer-motion';
import { formatSecondsToTime } from '../../utils/helpers';

const medals = ['🥇', '🥈', '🥉'];

const Leaderboard = ({ leaderboard = [], myRespondentId = null, compact = false }) => {
  if (!leaderboard || leaderboard.length === 0) {
    return (
      <div className="text-center py-8 text-gray-600 text-sm">
        No responses yet. Be the first to submit!
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <AnimatePresence>
        {leaderboard.map((entry, idx) => {
          const isMe = myRespondentId && entry.respondentId?.toString() === myRespondentId.toString();
          const medal = medals[idx];
          return (
            <motion.div
              key={entry.respondentId || idx}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ delay: idx * 0.05, type: 'spring', stiffness: 300 }}
              layout
              className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
                isMe
                  ? 'border-sky-500/40 bg-sky-500/10'
                  : idx < 3
                  ? 'border-amber-500/20 bg-amber-500/5'
                  : 'border-white/5 bg-[#1a1a1a]'
              }`}
            >
              {/* Rank */}
              <div className="w-8 h-8 flex items-center justify-center flex-shrink-0">
                {medal ? (
                  <span className="text-lg">{medal}</span>
                ) : (
                  <span className="text-sm font-bold text-gray-500">#{entry.rank}</span>
                )}
              </div>

              {/* Avatar */}
              {!compact && (
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-sky-500 to-cyan-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                  {entry.name?.[0]?.toUpperCase() || '?'}
                </div>
              )}

              {/* Name */}
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-semibold truncate ${isMe ? 'text-sky-300' : 'text-gray-200'}`}>
                  {entry.name} {isMe && <span className="text-xs text-sky-500 font-normal">(you)</span>}
                </p>
                {!compact && (
                  <p className="text-[11px] text-gray-600">{formatSecondsToTime(entry.timeTaken)}</p>
                )}
              </div>

              {/* Score */}
              <div className="text-right flex-shrink-0">
                <p className={`text-sm font-bold ${isMe ? 'text-sky-300' : idx < 3 ? 'text-amber-400' : 'text-gray-300'}`}>
                  {entry.score}/{entry.maxScore}
                </p>
                <p className="text-[10px] text-gray-600">{entry.percentage}%</p>
              </div>

              {/* Progress bar */}
              {!compact && (
                <div className="w-16 h-1.5 bg-white/5 rounded-full overflow-hidden flex-shrink-0">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${entry.percentage}%` }}
                    transition={{ delay: idx * 0.05 + 0.2, duration: 0.5 }}
                    className={`h-full rounded-full ${idx < 3 ? 'bg-amber-400' : 'bg-sky-500'}`}
                  />
                </div>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};

export default Leaderboard;
