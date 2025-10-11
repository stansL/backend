import { KittyLoan, KittyConfig, LoanHistory } from '../models/index.js';
import { Op } from 'sequelize';
import logger from '../config/logger.js';

/**
 * Background job to update loan statuses based on business rules
 * 
 * Business Rules:
 * 1. ACTIVE/PARTIALLY_PAID → PENDING_DEFAULT: After grace period expires (due date + grace days)
 *    - Loan remains ACTIVE during grace period (members can still pay)
 *    - After grace period, moves to PENDING_DEFAULT for admin review
 *    - Admin can then either approve default or grant extension
 * 
 * Runs: Every hour (recommended for grace period compliance)
 * Performance: ~100-500ms for 1000 loans
 */
export async function updateLoanStatuses() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const results = {
    checked: 0,
    updatedToPendingDefault: 0,
    errors: [],
    gracePeriodDays: 3, // Default, overridden by config
  };

  try {
    logger.info('[LoanStatusJob] Starting hourly loan status update...');

    // Get active configuration for grace period
    const config = await KittyConfig.findOne({
      where: { isActive: true },
      attributes: ['gracePeriodDays'],
    });

    if (!config) {
      logger.warn('[LoanStatusJob] No active configuration found, using default grace period: 3 days');
      results.gracePeriodDays = 3;
    } else {
      results.gracePeriodDays = config.gracePeriodDays;
      logger.info(`[LoanStatusJob] Using grace period from config: ${config.gracePeriodDays} days`);
    }

    // ========================================
    // RULE: ACTIVE/PARTIALLY_PAID → PENDING_DEFAULT
    // After grace period expires (due date + grace period days)
    // ========================================
    const gracePeriodExpiryDate = new Date(today);
    gracePeriodExpiryDate.setDate(gracePeriodExpiryDate.getDate() - results.gracePeriodDays);
    
    // Find loans past grace period that need admin review
    const loansToMarkForDefault = await KittyLoan.findAll({
      where: {
        status: {
          [Op.in]: ['ACTIVE', 'PARTIALLY_PAID', 'ROLLED_OVER'],
        },
        dueDate: {
          [Op.lt]: gracePeriodExpiryDate, // Due date + grace period has passed
        },
        exemptFromAutoDefault: false, // Respect manual exemptions
      },
      attributes: ['id', 'loanId', 'userId', 'dueDate', 'principalAmount'],
    });

    // Update each loan and create audit trail
    for (const loan of loansToMarkForDefault) {
      try {
        const daysOverdue = Math.floor((today - new Date(loan.dueDate)) / (1000 * 60 * 60 * 24));
        const oldStatus = loan.status;
        
        await loan.update({ status: 'PENDING_DEFAULT' });
        
        // Create audit trail
        await LoanHistory.logAction(
          loan.id,
          'STATUS_CHANGED',
          `Loan automatically marked as PENDING_DEFAULT - grace period of ${results.gracePeriodDays} days expired (${daysOverdue} days overdue total)`,
          1, // System user ID
          null,
          { 
            oldStatus, 
            newStatus: 'PENDING_DEFAULT', 
            reason: 'Grace period expired',
            daysOverdue,
            gracePeriodDays: results.gracePeriodDays,
            autoUpdated: true,
          },
          null,
        );
        
        results.updatedToPendingDefault++;
      } catch (error) {
        logger.error(`[LoanStatusJob] Error updating loan ${loan.loanId}:`, error);
        results.errors.push({
          loanId: loan.loanId,
          error: error.message,
        });
      }
    }

    if (results.updatedToPendingDefault > 0) {
      logger.warn(`[LoanStatusJob] ⚠️  Updated ${results.updatedToPendingDefault} loan(s) to PENDING_DEFAULT (grace period expired - requires admin review)`);
    } else {
      logger.info('[LoanStatusJob] ✅ No loans requiring status update');
    }

    // ========================================
    // STATISTICS
    // ========================================
    results.checked = await KittyLoan.count({
      where: {
        status: {
          [Op.notIn]: ['COMPLETED', 'DEFAULTED', 'WRITTEN_OFF'],
        },
      },
    });

    // Summary log
    logger.info('[LoanStatusJob] ✅ Status update complete:', {
      totalLoansChecked: results.checked,
      markedPendingDefault: results.updatedToPendingDefault,
      errors: results.errors.length,
      gracePeriodUsed: `${results.gracePeriodDays} days`,
    });

    return results;

  } catch (error) {
    logger.error('[LoanStatusJob] ❌ Fatal error during status update:', error);
    results.errors.push({ critical: true, error: error.message });
    throw error;
  }
}

/**
 * Dry run mode - Preview what would be updated without making changes
 */
export async function updateLoanStatusesDryRun() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  try {
    logger.info('[LoanStatusJob] 🔍 Running DRY RUN (no changes will be made)');

    // Get grace period
    const config = await KittyConfig.findOne({
      where: { isActive: true },
      attributes: ['gracePeriodDays'],
    });
    const gracePeriodDays = config ? config.gracePeriodDays : 3;

    // Count loans past grace period that would be marked for default
    const gracePeriodExpiryDate = new Date(today);
    gracePeriodExpiryDate.setDate(gracePeriodExpiryDate.getDate() - gracePeriodDays);
    
    const wouldBePendingDefault = await KittyLoan.count({
      where: {
        status: { [Op.in]: ['ACTIVE', 'PARTIALLY_PAID', 'ROLLED_OVER'] },
        dueDate: { [Op.lt]: gracePeriodExpiryDate },
        exemptFromAutoDefault: false,
      },
    });

    // Count loans currently overdue (within grace period)
    const currentlyOverdue = await KittyLoan.count({
      where: {
        status: { [Op.in]: ['ACTIVE', 'PARTIALLY_PAID', 'ROLLED_OVER'] },
        dueDate: { 
          [Op.lt]: today,
          [Op.gte]: gracePeriodExpiryDate, // Due but within grace period
        },
      },
    });

    // Get sample loans
    const samplePendingDefault = await KittyLoan.findAll({
      where: {
        status: { [Op.in]: ['ACTIVE', 'PARTIALLY_PAID'] },
        dueDate: { [Op.lt]: gracePeriodExpiryDate },
        exemptFromAutoDefault: false,
      },
      limit: 5,
      attributes: ['id', 'loanId', 'dueDate', 'status'],
    });

    const sampleWithinGrace = await KittyLoan.findAll({
      where: {
        status: { [Op.in]: ['ACTIVE', 'PARTIALLY_PAID'] },
        dueDate: { 
          [Op.lt]: today,
          [Op.gte]: gracePeriodExpiryDate,
        },
      },
      limit: 5,
      attributes: ['id', 'loanId', 'dueDate', 'status'],
    });

    const results = {
      dryRun: true,
      wouldUpdate: {
        toPendingDefault: wouldBePendingDefault,
        withinGracePeriod: currentlyOverdue,
      },
      gracePeriodDays,
      samples: {
        pendingDefault: samplePendingDefault.map(l => ({ 
          id: l.loanId, 
          dueDate: l.dueDate,
          daysOverdue: Math.floor((today - new Date(l.dueDate)) / (1000 * 60 * 60 * 24)),
          status: 'Would mark as PENDING_DEFAULT',
        })),
        withinGrace: sampleWithinGrace.map(l => ({ 
          id: l.loanId, 
          dueDate: l.dueDate,
          daysOverdue: Math.floor((today - new Date(l.dueDate)) / (1000 * 60 * 60 * 24)),
          status: `Within ${gracePeriodDays}-day grace period`,
        })),
      },
    };

    logger.info('[LoanStatusJob] 📊 Dry run results:', results);
    // eslint-disable-next-line no-console
    console.log('\n=== DRY RUN RESULTS ===');
    // eslint-disable-next-line no-console
    console.log(`Would update ${wouldBePendingDefault} loans to PENDING_DEFAULT (grace period expired)`);
    // eslint-disable-next-line no-console
    console.log(`${currentlyOverdue} loans currently overdue but within ${gracePeriodDays}-day grace period`);
    // eslint-disable-next-line no-console
    console.log(`Grace period: ${gracePeriodDays} days`);
    // eslint-disable-next-line no-console
    console.log('\nSample loans that would be marked PENDING_DEFAULT:');
    // eslint-disable-next-line no-console
    console.table(results.samples.pendingDefault);
    // eslint-disable-next-line no-console
    console.log('\nSample loans within grace period (no action):');
    // eslint-disable-next-line no-console
    console.table(results.samples.withinGrace);

    return results;

  } catch (error) {
    logger.error('[LoanStatusJob] Error in dry run:', error);
    throw error;
  }
}

// ========================================
// CLI EXECUTION
// ========================================
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const isDryRun = args.includes('--dry-run') || args.includes('-d');

  if (isDryRun) {
    // eslint-disable-next-line no-console
    console.log('🔍 Running in DRY RUN mode (no changes will be made)\n');
    updateLoanStatusesDryRun()
      .then(() => {
        // eslint-disable-next-line no-console
        console.log('\n✅ Dry run complete');
        process.exit(0);
      })
      .catch(error => {
        // eslint-disable-next-line no-console
        console.error('\n❌ Dry run failed:', error);
        process.exit(1);
      });
  } else {
    // eslint-disable-next-line no-console
    console.log('⚙️ Running loan status update job...\n');
    updateLoanStatuses()
      .then(results => {
        // eslint-disable-next-line no-console
        console.log('\n✅ Update complete:', results);
        process.exit(0);
      })
      .catch(error => {
        // eslint-disable-next-line no-console
        console.error('\n❌ Update failed:', error);
        process.exit(1);
      });
  }
}
