import cron from 'node-cron';
import { updateLoanStatuses } from './updateLoanStatuses.js';
import logger from '../config/logger.js';

/**
 * Setup cron jobs for automated loan status updates
 * 
 * Schedule: Every hour (0 * * * *)
 * Purpose: Keep loan statuses current with business rules
 * 
 * Business Rules Enforced:
 * - ACTIVE/PARTIALLY_PAID → PENDING_DEFAULT after grace period expires
 *   (Loans remain ACTIVE during grace period for member payments)
 */
export function initializeScheduler() {
  logger.info('[Scheduler] Initializing loan status update scheduler...');

  // Run loan status update every hour
  // Cron format: minute hour day month weekday
  // '0 * * * *' = At minute 0 of every hour
  cron.schedule('0 * * * *', async () => {
    logger.info('[Scheduler] 🔄 Running hourly loan status update');
    
    try {
      const results = await updateLoanStatuses();
      
      // Log summary
      if (results.updatedToPendingDefault > 0) {
        logger.warn('[Scheduler] ⚠️ Loan statuses updated:', {
          pendingDefault: results.updatedToPendingDefault,
        });
      } else {
        logger.info('[Scheduler] ✅ No status updates needed');
      }
      
    } catch (error) {
      logger.error('[Scheduler] ❌ Hourly update failed:', error);
    }
  }, {
    timezone: 'Africa/Nairobi',
    scheduled: true,
  });

  logger.info('[Scheduler] ✅ Cron jobs initialized - Running every hour at :00');
  logger.info('[Scheduler] 📅 Next run: Top of the hour');
}

/**
 * Stop all scheduled jobs (for testing/shutdown)
 */
export function stopScheduler() {
  logger.info('[Scheduler] Stopping all scheduled jobs...');
  cron.getTasks().forEach(task => task.stop());
  logger.info('[Scheduler] All jobs stopped');
}
