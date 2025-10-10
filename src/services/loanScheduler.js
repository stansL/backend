import cron from 'node-cron';
import { Op, Transaction } from 'sequelize';
import { KittyConfig, KittyLoan, MemberLoanStatus, User, LoanHistory } from '../models/index.js';
import sequelize from '../config/database.js';
import logger from '../config/logger.js';
import notificationService from './notificationService.js';

/**
 * Loan Scheduler Service
 * Handles automated defaulting of overdue loans based on configuration
 */
class LoanScheduler {
  constructor() {
    this.isRunning = false;
    this.dailyJob = null;
    this.stats = {
      lastRun: null,
      loansDefaulted: 0,
      loansWarned: 0,
      errors: [],
    };
  }

  /**
   * Initialize the scheduler (called from server.js)
   */
  start() {
    // Run daily at 2:00 AM
    this.dailyJob = cron.schedule('0 2 * * *', async () => {
      await this.runDailyAutoDefaultCheck();
    });

    logger.info('✅ Loan scheduler started - Daily auto-default check at 2:00 AM');
  }

  /**
   * Stop the scheduler
   */
  stop() {
    if (this.dailyJob) {
      this.dailyJob.stop();
      logger.info('⏹️ Loan scheduler stopped');
    }
  }

  /**
   * Main daily check for auto-defaults
   */
  async runDailyAutoDefaultCheck() {
    if (this.isRunning) {
      logger.warn('⚠️ Auto-default check already running, skipping...');
      return;
    }

    this.isRunning = true;
    const startTime = Date.now();
    
    try {
      logger.info('🕐 Starting daily auto-default check...');

      // Get active configuration
      const config = await KittyConfig.findOne({ where: { isActive: true } });
      
      if (!config) {
        logger.error('❌ No active kitty configuration found');
        return;
      }

      if (!config.autoDefault) {
        logger.info('⏭️ Auto-default disabled in configuration, skipping');
        return;
      }

      logger.info(`📋 Auto-default enabled | Grace Period: ${config.gracePeriodDays} days`);

      const summary = {
        date: new Date().toISOString().split('T')[0],
        loansChecked: 0,
        loansDefaulted: 0,
        loansPendingReview: 0,
        loansWarned: 0,
        totalAmountDefaulted: 0,
        errors: [],
      };

      // Step 1: Send grace period notifications for newly overdue loans
      await this.sendGracePeriodNotifications(config, summary);

      // Step 2: Send pre-default warnings (loans at end of grace period)
      await this.sendPreDefaultWarnings(config, summary);

      // Step 3: Process auto-defaults (loans past grace period)
      await this.processAutoDefaults(config, summary);

      // Step 4: Send admin summary
      await notificationService.sendAdminDailySummary(summary);

      const duration = ((Date.now() - startTime) / 1000).toFixed(2);
      logger.info(`✅ Daily auto-default check completed in ${duration}s | Defaulted: ${summary.loansDefaulted} | Warned: ${summary.loansWarned}`);

      this.stats.lastRun = new Date();
      this.stats.loansDefaulted += summary.loansDefaulted;
      this.stats.loansWarned += summary.loansWarned;
      
    } catch (error) {
      logger.error('❌ Error in daily auto-default check:', error);
      await notificationService.sendAdminErrorAlert('Daily auto-default check failed', {
        error: error.message,
        stack: error.stack,
      });
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Send notifications for loans that just became overdue (start of grace period)
   */
  async sendGracePeriodNotifications(config, summary) {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);

      // Find loans that became overdue in the last day
      const newlyOverdueLoans = await KittyLoan.findAll({
        where: {
          status: ['ACTIVE', 'PARTIALLY_PAID', 'ROLLED_OVER'],
          currentDueDate: {
            [Op.gte]: yesterday,
            [Op.lt]: today,
          },
        },
        include: [
          { model: User, as: 'borrower', attributes: ['id', 'firstName', 'lastName', 'email', 'phone'] },
        ],
      });

      logger.info(`📧 Found ${newlyOverdueLoans.length} loans entering grace period`);

      for (const loan of newlyOverdueLoans) {
        try {
          await notificationService.sendGracePeriodNotification(loan, loan.borrower, config);
          summary.loansWarned++;
        } catch (error) {
          logger.error(`Failed to send grace period notification for loan ${loan.loanId}:`, error);
          summary.errors.push({ loanId: loan.loanId, error: error.message });
        }
      }
    } catch (error) {
      logger.error('Error sending grace period notifications:', error);
      throw error;
    }
  }

  /**
   * Send pre-default warnings for loans nearing the end of grace period
   */
  async sendPreDefaultWarnings(config, summary) {
    try {
      // Calculate warning date (grace period - 1 day as final warning)
      const warningThreshold = new Date();
      warningThreshold.setDate(warningThreshold.getDate() - (config.gracePeriodDays - 1));
      warningThreshold.setHours(0, 0, 0, 0);

      const nextDay = new Date(warningThreshold);
      nextDay.setDate(nextDay.getDate() + 1);

      // Find loans at the warning threshold
      const loansAtRisk = await KittyLoan.findAll({
        where: {
          status: ['ACTIVE', 'PARTIALLY_PAID', 'ROLLED_OVER'],
          currentDueDate: {
            [Op.gte]: warningThreshold,
            [Op.lt]: nextDay,
          },
          exemptFromAutoDefault: false,
        },
        include: [
          { 
            model: User, 
            as: 'borrower', 
            attributes: ['id', 'firstName', 'lastName', 'email', 'phone'],
            include: [{
              model: MemberLoanStatus,
              as: 'loanStatus',
              where: { exemptFromAutoDefault: false },
              required: false,
            }],
          },
        ],
      });

      // Filter out exempt members
      const eligibleLoans = loansAtRisk.filter(loan => 
        !loan.borrower.loanStatus || !loan.borrower.loanStatus.exemptFromAutoDefault,
      );

      logger.warn(`⚠️ Found ${eligibleLoans.length} loans at final warning stage (1 day until auto-default)`);

      for (const loan of eligibleLoans) {
        try {
          await notificationService.sendPreDefaultWarning(loan, loan.borrower, 1);
          summary.loansWarned++;
        } catch (error) {
          logger.error(`Failed to send pre-default warning for loan ${loan.loanId}:`, error);
          summary.errors.push({ loanId: loan.loanId, error: error.message });
        }
      }
    } catch (error) {
      logger.error('Error sending pre-default warnings:', error);
      throw error;
    }
  }

  /**
   * Process auto-defaults for loans past grace period
   */
  async processAutoDefaults(config, summary) {
    try {
      // Calculate threshold date (current date - grace period days)
      const thresholdDate = new Date();
      thresholdDate.setDate(thresholdDate.getDate() - config.gracePeriodDays);
      thresholdDate.setHours(0, 0, 0, 0);

      // Find loans eligible for auto-default
      const overdueLoans = await KittyLoan.findAll({
        where: {
          status: ['ACTIVE', 'PARTIALLY_PAID', 'ROLLED_OVER'],
          currentDueDate: { [Op.lt]: thresholdDate },
          exemptFromAutoDefault: false,
        },
        include: [
          { 
            model: User, 
            as: 'borrower', 
            attributes: ['id', 'firstName', 'lastName', 'email'],
            include: [{
              model: MemberLoanStatus,
              as: 'loanStatus',
              where: { exemptFromAutoDefault: false },
              required: false,
            }],
          },
        ],
        limit: parseInt(process.env.MAX_DAILY_AUTO_DEFAULTS || '50'), // Safety limit
      });

      // Filter out exempt members
      const eligibleLoans = overdueLoans.filter(loan => 
        !loan.borrower.loanStatus || !loan.borrower.loanStatus.exemptFromAutoDefault,
      );

      summary.loansChecked = eligibleLoans.length;
      logger.info(`📊 Found ${eligibleLoans.length} loans eligible for auto-default`);

      for (const loan of eligibleLoans) {
        try {
          // Move to PENDING_DEFAULT for manual review
          await this.markLoanAsPendingDefault(loan, config);
          summary.loansPendingReview++;
          
          // Optionally auto-approve (if manual review not required)
          if (process.env.SKIP_MANUAL_REVIEW === 'true') {
            const result = await this.markLoanAsDefault(loan, config);
            if (result.success) {
              summary.loansDefaulted++;
              summary.totalAmountDefaulted += parseFloat(loan.getTotalOutstanding());
            }
          }
        } catch (error) {
          logger.error(`Failed to process loan ${loan.loanId} for auto-default:`, error);
          summary.errors.push({ loanId: loan.loanId, error: error.message });
        }
      }
    } catch (error) {
      logger.error('Error processing auto-defaults:', error);
      throw error;
    }
  }

  /**
   * Mark loan as PENDING_DEFAULT for manual review
   */
  async markLoanAsPendingDefault(loan, config) {
    const transaction = await sequelize.transaction({
      isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED,
    });

    try {
      await loan.update({
        status: 'PENDING_DEFAULT',
      }, { transaction });

      await LoanHistory.create({
        loanId: loan.id,
        action: 'PENDING_DEFAULT',
        description: 'Loan marked as pending default by automated system',
        amountInvolved: loan.getTotalOutstanding(),
        performedBy: null, // System action
        metadata: {
          gracePeriodDays: config.gracePeriodDays,
          daysOverdue: loan.getDaysOverdue(),
          autoDefaultEnabled: true,
        },
      }, { transaction });

      await transaction.commit();

      logger.info(`🔄 Loan ${loan.loanId} moved to PENDING_DEFAULT for review`);
      return { success: true };
    } catch (error) {
      await transaction.rollback();
      logger.error(`Failed to mark loan ${loan.loanId} as pending default:`, error);
      throw error;
    }
  }

  /**
   * Mark loan as DEFAULTED (automated version)
   */
  async markLoanAsDefault(loan, config) {
    const transaction = await sequelize.transaction({
      isolationLevel: Transaction.ISOLATION_LEVELS.READ_COMMITTED,
    });

    try {
      const blockUntilDate = new Date();
      blockUntilDate.setMonth(blockUntilDate.getMonth() + config.defaultBlockDurationMonths);

      const outstandingAmount = loan.getTotalOutstanding();

      // Update loan status
      await loan.update({
        status: 'DEFAULTED',
        defaultDate: new Date(),
      }, { transaction });

      // Update member loan status
      let memberStatus = await MemberLoanStatus.findOne({
        where: { userId: loan.userId },
        transaction,
        lock: Transaction.LOCK.UPDATE,
      });

      if (!memberStatus) {
        // Create if doesn't exist
        memberStatus = await MemberLoanStatus.create({
          userId: loan.userId,
          isEligible: false,
          blockedUntil: blockUntilDate,
          blockReason: 'DEFAULT',
          lastPaymentBehavior: 'DEFAULTED',
          totalDefaults: 1,
          lastDefaultDate: new Date(),
          notes: `Auto-defaulted by system after ${config.gracePeriodDays} day grace period`,
        }, { transaction });
      } else {
        await memberStatus.update({
          isEligible: false,
          blockedUntil: blockUntilDate,
          blockReason: 'DEFAULT',
          lastPaymentBehavior: 'DEFAULTED',
          totalDefaults: memberStatus.totalDefaults + 1,
          lastDefaultDate: new Date(),
          notes: `Auto-defaulted by system after ${config.gracePeriodDays} day grace period`,
        }, { transaction });
      }

      // Log in history
      await LoanHistory.create({
        loanId: loan.id,
        action: 'DEFAULTED',
        description: 'Loan automatically defaulted by system',
        amountInvolved: outstandingAmount,
        performedBy: null, // System action
        metadata: {
          reason: 'AUTO_DEFAULT',
          blockUntilDate: blockUntilDate.toISOString(),
          outstandingPrincipal: loan.outstandingPrincipal,
          outstandingInterest: loan.outstandingInterest,
          daysOverdue: loan.getDaysOverdue(),
          gracePeriodDays: config.gracePeriodDays,
          automated: true,
        },
      }, { transaction });

      await transaction.commit();

      // Send notification
      const borrower = loan.borrower || await User.findByPk(loan.userId);
      await notificationService.sendDefaultNotification(loan, borrower, blockUntilDate);

      logger.info(`✅ Auto-defaulted loan ${loan.loanId} | Amount: ${outstandingAmount} | Member blocked until ${blockUntilDate.toLocaleDateString()}`);
      
      return { success: true, outstandingAmount, blockUntilDate };
    } catch (error) {
      await transaction.rollback();
      logger.error(`Failed to auto-default loan ${loan.loanId}:`, error);
      throw error;
    }
  }

  /**
   * Manual trigger for testing (can be called from API endpoint)
   */
  async triggerManualRun() {
    logger.info('🔧 Manual trigger: Running auto-default check...');
    await this.runDailyAutoDefaultCheck();
  }

  /**
   * Get scheduler statistics
   */
  async getStats() {
    try {
      // Get current configuration to check if auto-default is enabled
      const config = await KittyConfig.findOne({ where: { isActive: true } });
      
      if (!config) {
        logger.warn('⚠️ No active KittyConfig found when fetching auto-default stats');
      } else {
        logger.info(`📊 Auto-default stats - Config found: autoDefault=${config.autoDefault}, gracePeriod=${config.gracePeriodDays}`);
      }
      
      // Count pending defaults and exemptions
      const pendingReviewCount = await KittyLoan.count({
        where: { status: 'PENDING_DEFAULT' },
      });
      
      const exemptedMembersCount = await MemberLoanStatus.count({
        where: { exemptFromAutoDefault: true },
      });
      
      const exemptedLoansCount = await KittyLoan.count({
        where: { exemptFromAutoDefault: true },
      });

      const statsResponse = {
        ...this.stats,
        enabled: config ? config.autoDefault : false,
        gracePeriodDays: config ? config.gracePeriodDays : 0,
        pendingReviewCount,
        exemptedMembersCount,
        exemptedLoansCount,
        todayProcessed: this.stats.loansDefaulted || 0,
        totalAutoDefaulted: this.stats.loansDefaulted || 0, // This should be cumulative from DB in production
        isRunning: this.isRunning,
        scheduledTime: '2:00 AM daily',
        status: this.dailyJob ? 'active' : 'stopped',
        recentActivity: [], // TODO: Implement recent activity tracking
      };
      
      logger.info(`✅ Returning auto-default stats: enabled=${statsResponse.enabled}, pending=${pendingReviewCount}, exemptedMembers=${exemptedMembersCount}`);
      
      return statsResponse;
    } catch (error) {
      logger.error('❌ Error fetching auto-default stats:', error);
      return {
        ...this.stats,
        enabled: false,
        gracePeriodDays: 0,
        pendingReviewCount: 0,
        exemptedMembersCount: 0,
        exemptedLoansCount: 0,
        todayProcessed: 0,
        totalAutoDefaulted: 0,
        isRunning: this.isRunning,
        scheduledTime: '2:00 AM daily',
        status: this.dailyJob ? 'active' : 'stopped',
        recentActivity: [],
      };
    }
  }
}

export default new LoanScheduler();
