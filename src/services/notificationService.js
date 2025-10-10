import logger from '../config/logger.js';

/**
 * Notification Service for Auto-Default System
 * Handles sending notifications for grace period start, pre-default warnings, and post-default alerts
 */
class NotificationService {
  /**
   * Send notification when grace period starts (loan becomes overdue)
   * @param {Object} loan - The loan object
   * @param {Object} borrower - The borrower user object
   * @param {Object} config - Kitty configuration
   */
  async sendGracePeriodNotification(loan, borrower, config) {
    try {
      const daysOverdue = loan.getDaysOverdue();
      const gracePeriodEnds = new Date(loan.currentDueDate);
      gracePeriodEnds.setDate(gracePeriodEnds.getDate() + config.gracePeriodDays);

      const notification = {
        to: borrower.email,
        subject: 'Loan Payment Overdue - Grace Period Active',
        body: `
Dear ${borrower.firstName} ${borrower.lastName},

Your loan ${loan.loanId} is now overdue by ${daysOverdue} day(s).

Loan Details:
- Principal: KES ${parseFloat(loan.outstandingPrincipal).toLocaleString()}
- Interest: KES ${parseFloat(loan.outstandingInterest).toLocaleString()}
- Total Outstanding: KES ${loan.getTotalOutstanding().toLocaleString()}
- Original Due Date: ${new Date(loan.currentDueDate).toLocaleDateString()}

You are currently in a ${config.gracePeriodDays}-day grace period.

⚠️ IMPORTANT: If payment is not received by ${gracePeriodEnds.toLocaleDateString()}, 
late fees will apply and your loan may be subject to automatic default after the grace period.

Please make payment as soon as possible to avoid additional charges.

Thank you,
DecaSoft Kitty Management
        `,
        type: 'GRACE_PERIOD_START',
        priority: 'high',
        metadata: {
          loanId: loan.loanId,
          daysOverdue,
          gracePeriodDays: config.gracePeriodDays,
          gracePeriodEnds: gracePeriodEnds.toISOString(),
        },
      };

      logger.info(`📧 Sending grace period notification for loan ${loan.loanId} to ${borrower.email}`);
      
      // TODO: Integrate with actual email/SMS service
      // await emailService.send(notification);
      // await smsService.send({ phone: borrower.phone, message: notification.body });

      return notification;
    } catch (error) {
      logger.error(`Failed to send grace period notification for loan ${loan.loanId}:`, error);
      throw error;
    }
  }

  /**
   * Send pre-default warning notification
   * @param {Object} loan - The loan object
   * @param {Object} borrower - The borrower user object
   * @param {Number} daysUntilDefault - Days remaining before auto-default
   */
  async sendPreDefaultWarning(loan, borrower, daysUntilDefault) {
    try {
      const defaultDate = new Date();
      defaultDate.setDate(defaultDate.getDate() + daysUntilDefault);

      const notification = {
        to: borrower.email,
        subject: '⚠️ URGENT: Loan Auto-Default Warning',
        body: `
Dear ${borrower.firstName} ${borrower.lastName},

⚠️ URGENT ACTION REQUIRED ⚠️

Your loan ${loan.loanId} will be AUTOMATICALLY DEFAULTED in ${daysUntilDefault} day(s) on ${defaultDate.toLocaleDateString()}.

Loan Details:
- Principal Outstanding: KES ${parseFloat(loan.outstandingPrincipal).toLocaleString()}
- Interest Outstanding: KES ${parseFloat(loan.outstandingInterest).toLocaleString()}
- Total Amount Due: KES ${loan.getTotalOutstanding().toLocaleString()}
- Days Overdue: ${loan.getDaysOverdue()}

CONSEQUENCES OF DEFAULT:
❌ Your account will be blocked for 6 months
❌ You will be ineligible for future loans
❌ Your loan will be marked as defaulted
❌ Collection proceedings may be initiated

TO AVOID DEFAULT:
✅ Make payment immediately
✅ Contact administration to discuss payment arrangements
✅ Settle at least the interest portion to request rollover

Please act NOW to avoid these consequences.

Contact: [Admin Email/Phone]

DecaSoft Kitty Management
        `,
        type: 'PRE_DEFAULT_WARNING',
        priority: 'urgent',
        metadata: {
          loanId: loan.loanId,
          daysUntilDefault,
          defaultDate: defaultDate.toISOString(),
          outstandingAmount: loan.getTotalOutstanding(),
        },
      };

      logger.warn(`⚠️ Sending pre-default warning for loan ${loan.loanId} to ${borrower.email} (${daysUntilDefault} days remaining)`);
      
      // TODO: Integrate with actual email/SMS service
      // await emailService.send(notification);
      // await smsService.send({ phone: borrower.phone, message: notification.body });

      return notification;
    } catch (error) {
      logger.error(`Failed to send pre-default warning for loan ${loan.loanId}:`, error);
      throw error;
    }
  }

  /**
   * Send post-default notification to borrower
   * @param {Object} loan - The loan object
   * @param {Object} borrower - The borrower user object
   * @param {Date} blockUntilDate - Date when block expires
   */
  async sendDefaultNotification(loan, borrower, blockUntilDate) {
    try {
      const notification = {
        to: borrower.email,
        subject: 'Loan Defaulted - Account Blocked',
        body: `
Dear ${borrower.firstName} ${borrower.lastName},

Your loan ${loan.loanId} has been marked as DEFAULTED.

Loan Details:
- Defaulted Amount: KES ${loan.getTotalOutstanding().toLocaleString()}
- Default Date: ${new Date().toLocaleDateString()}

ACCOUNT STATUS:
❌ Your account is now BLOCKED
❌ You are INELIGIBLE for new loans
❌ Block expires: ${blockUntilDate.toLocaleDateString()}

The outstanding amount will be recovered from your contributions.

If you believe this is an error, please contact administration immediately.

DecaSoft Kitty Management
        `,
        type: 'LOAN_DEFAULTED',
        priority: 'urgent',
        metadata: {
          loanId: loan.loanId,
          defaultDate: new Date().toISOString(),
          blockUntilDate: blockUntilDate.toISOString(),
          outstandingAmount: loan.getTotalOutstanding(),
        },
      };

      logger.info(`📧 Sending default notification for loan ${loan.loanId} to ${borrower.email}`);
      
      // TODO: Integrate with actual email/SMS service
      // await emailService.send(notification);

      return notification;
    } catch (error) {
      logger.error(`Failed to send default notification for loan ${loan.loanId}:`, error);
      throw error;
    }
  }

  /**
   * Send daily summary to administrators
   * @param {Object} summary - Summary of auto-default operations
   */
  async sendAdminDailySummary(summary) {
    try {
      const {
        date,
        loansChecked,
        loansDefaulted,
        loansPendingReview,
        loansWarned,
        totalAmountDefaulted,
        errors,
      } = summary;

      const notification = {
        to: process.env.ADMIN_EMAIL || 'admin@decasoft.com',
        subject: `Auto-Default Daily Report - ${date}`,
        body: `
Daily Auto-Default System Report
Date: ${date}

SUMMARY:
- Loans Checked: ${loansChecked}
- Loans Defaulted: ${loansDefaulted}
- Pending Review: ${loansPendingReview}
- Warnings Sent: ${loansWarned}
- Total Amount Defaulted: KES ${totalAmountDefaulted.toLocaleString()}

${errors.length > 0 ? `
ERRORS (${errors.length}):
${errors.map((e, i) => `${i + 1}. Loan ${e.loanId}: ${e.error}`).join('\n')}
` : 'No errors reported.'}

${loansDefaulted > 0 ? `
ACTION REQUIRED:
- Review defaulted loans
- Verify member account blocks
- Check recovery process status
` : ''}

View full details in the admin dashboard.

DecaSoft Auto-Default System
        `,
        type: 'ADMIN_DAILY_SUMMARY',
        priority: 'normal',
        metadata: summary,
      };

      logger.info(`📊 Sending admin daily summary: ${loansDefaulted} loans defaulted`);
      
      // TODO: Integrate with actual email service
      // await emailService.send(notification);

      return notification;
    } catch (error) {
      logger.error('Failed to send admin daily summary:', error);
      throw error;
    }
  }

  /**
   * Send error alert to administrators
   * @param {String} message - Error message
   * @param {Object} details - Error details
   */
  async sendAdminErrorAlert(message, details) {
    try {
      const notification = {
        to: process.env.ADMIN_EMAIL || 'admin@decasoft.com',
        subject: '🚨 Auto-Default System Error',
        body: `
CRITICAL ERROR IN AUTO-DEFAULT SYSTEM

Error: ${message}

Details:
${JSON.stringify(details, null, 2)}

Timestamp: ${new Date().toISOString()}

Please investigate immediately.

DecaSoft Auto-Default System
        `,
        type: 'ADMIN_ERROR_ALERT',
        priority: 'critical',
        metadata: details,
      };

      logger.error(`🚨 Sending admin error alert: ${message}`);
      
      // TODO: Integrate with actual email service
      // await emailService.send(notification);

      return notification;
    } catch (error) {
      logger.error('Failed to send admin error alert:', error);
      throw error;
    }
  }
}

export default new NotificationService();
