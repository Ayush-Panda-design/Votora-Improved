import cron from 'node-cron';
import Poll from '../models/Poll.js';
import { POLL_STATUS } from '../constants/index.js';
import { emitPollExpired, emitPollActivated } from '../services/socket.service.js';

const startExpiryJob = () => {
  // Run every minute
  cron.schedule('* * * * *', async () => {
    try {
      const now = new Date();

      // 1. Expire active polls past their expiry time
      const expiredPolls = await Poll.find({
        status: POLL_STATUS.ACTIVE,
        expiresAt: { $lte: now },
      });

      if (expiredPolls.length > 0) {
        const ids = expiredPolls.map((p) => p._id);
        await Poll.updateMany({ _id: { $in: ids } }, { $set: { status: POLL_STATUS.EXPIRED } });
        expiredPolls.forEach((poll) => {
          emitPollExpired(poll._id.toString());
          console.log(`⏰ Poll expired: ${poll.title} (${poll.pollCode})`);
        });
      }

      // 2. Activate scheduled polls whose scheduledAt time has arrived
      const scheduledPolls = await Poll.find({
        status: POLL_STATUS.SCHEDULED,
        scheduledAt: { $lte: now },
      });

      if (scheduledPolls.length > 0) {
        const ids = scheduledPolls.map((p) => p._id);
        await Poll.updateMany({ _id: { $in: ids } }, { $set: { status: POLL_STATUS.ACTIVE } });
        scheduledPolls.forEach((poll) => {
          emitPollActivated(poll._id.toString(), poll.pollCode);
          console.log(`🚀 Scheduled poll activated: ${poll.title} (${poll.pollCode})`);
        });
      }
    } catch (err) {
      console.error('Cron job error:', err.message);
    }
  });

  console.log('✅ Poll expiry + scheduler cron job started');
};

export default startExpiryJob;
