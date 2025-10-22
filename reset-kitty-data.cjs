/**
 * 🧪 KITTY MANAGEMENT - DATABASE RESET SCRIPT
 * 
 * Purpose: Safely reset all loan-related data while preserving user accounts
 *          and other critical data for fresh testing.
 * 
 * What this script does:
 * ✅ Deletes all loan history records
 * ✅ Deletes all loan repayment records
 * ✅ Deletes all loan records
 * ✅ Resets member loan status to defaults
 * ✅ Preserves kitty balance and configuration
 * ✅ Preserves all user accounts
 * ✅ Preserves member transactions (contributions, etc.)
 * 
 * Safety Features:
 * ✅ Transaction-based (rolls back on error)
 * ✅ Manual confirmation required
 * ✅ Dry run mode available
 * ✅ Comprehensive logging
 * ✅ Before/after statistics
 * 
 * Usage:
 *   node reset-kitty-data.cjs              // Interactive mode
 *   node reset-kitty-data.cjs --dry-run    // Preview mode (no changes)
 *   node reset-kitty-data.cjs --yes        // Skip confirmation (dangerous!)
 * 
 * ⚠️  WARNING: This will permanently delete all loan data!
 * ⚠️  ONLY use in testing/development environments!
 * ⚠️  BACKUP your database before running!
 */

const { Sequelize, DataTypes, Op } = require('sequelize');
const readline = require('readline');
require('dotenv').config();

// ANSI color codes for pretty terminal output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
};

const log = {
  success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
  error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`),
  warning: (msg) => console.log(`${colors.yellow}⚠️  ${msg}${colors.reset}`),
  info: (msg) => console.log(`${colors.blue}ℹ️  ${msg}${colors.reset}`),
  section: (msg) => console.log(`\n${colors.cyan}${colors.bright}${'='.repeat(70)}${colors.reset}`),
  title: (msg) => console.log(`${colors.cyan}${colors.bright}${msg}${colors.reset}`),
  data: (label, value) => console.log(`   ${label.padEnd(35)}: ${colors.bright}${value}${colors.reset}`),
};

// Parse command line arguments
const args = process.argv.slice(2);
const isDryRun = args.includes('--dry-run');
const skipConfirmation = args.includes('--yes');

// Initialize Sequelize
const sequelize = new Sequelize(
  process.env.DB_NAME || 'fonbvwsf_decasoft',
  process.env.DB_USER || 'fonbvwsf_decadmin',
  process.env.DB_PASS || '*L[=V3UfDteiVD3L',
  {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',
    logging: false,
  }
);

/**
 * Prompt user for confirmation
 */
async function promptConfirmation(message) {
  if (skipConfirmation) {
    log.warning('Skipping confirmation (--yes flag)');
    return true;
  }

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(`${colors.yellow}⚠️  ${message} ${colors.reset}`, (answer) => {
      rl.close();
      resolve(answer.trim().toUpperCase() === 'YES');
    });
  });
}

/**
 * Gather current database statistics
 */
async function gatherStatistics() {
  log.info('Gathering current database statistics...');

  try {
    // Count records in each table
    const [loanCount] = await sequelize.query('SELECT COUNT(*) as count FROM kitty_loan WHERE deleted_at IS NULL');
    const [repaymentCount] = await sequelize.query('SELECT COUNT(*) as count FROM loan_repayment WHERE deleted_at IS NULL');
    const [historyCount] = await sequelize.query('SELECT COUNT(*) as count FROM loan_history');
    const [memberStatusCount] = await sequelize.query('SELECT COUNT(*) as count FROM member_loan_status');
    const [userCount] = await sequelize.query('SELECT COUNT(*) as count FROM user WHERE deleted_at IS NULL');
    const [transactionCount] = await sequelize.query('SELECT COUNT(*) as count FROM member_transaction WHERE deleted_at IS NULL');

    // Get loan status breakdown
    const [loansByStatus] = await sequelize.query(`
      SELECT status, COUNT(*) as count 
      FROM kitty_loan 
      WHERE deleted_at IS NULL 
      GROUP BY status
    `);

    // Calculate total amounts
    const [totalAmounts] = await sequelize.query(`
      SELECT 
        COALESCE(SUM(principal_amount), 0) as totalPrincipal,
        COALESCE(SUM(interest_amount), 0) as totalInterest,
        COALESCE(SUM(outstanding_principal), 0) as outstandingPrincipal,
        COALESCE(SUM(outstanding_interest), 0) as outstandingInterest
      FROM kitty_loan
      WHERE deleted_at IS NULL
    `);

    // Calculate total repayments
    const [totalRepaid] = await sequelize.query(`
      SELECT 
        COALESCE(SUM(amount), 0) as totalAmount,
        COALESCE(SUM(principal_portion), 0) as totalPrincipal,
        COALESCE(SUM(interest_portion), 0) as totalInterest
      FROM loan_repayment
      WHERE deleted_at IS NULL AND status = 'CONFIRMED'
    `);

    // Get kitty config
    const [kittyConfig] = await sequelize.query(`
      SELECT 
        total_cap,
        current_interest_rate,
        is_active
      FROM kitty_config
      WHERE is_active = 1 AND deleted_at IS NULL
      LIMIT 1
    `);

    // Get member status summary
    const [memberStatusSummary] = await sequelize.query(`
      SELECT 
        COUNT(*) as totalMembers,
        SUM(CASE WHEN is_eligible = 1 THEN 1 ELSE 0 END) as eligibleMembers,
        SUM(CASE WHEN blocked_until IS NOT NULL AND blocked_until > NOW() THEN 1 ELSE 0 END) as blockedMembers,
        COALESCE(SUM(total_loans_taken), 0) as totalLoansTracked
      FROM member_loan_status
    `);

    return {
      loans: {
        total: loanCount[0].count,
        byStatus: loansByStatus,
        amounts: totalAmounts[0],
      },
      repayments: {
        total: repaymentCount[0].count,
        amounts: totalRepaid[0],
      },
      history: {
        total: historyCount[0].count,
      },
      memberStatus: {
        total: memberStatusCount[0].count,
        summary: memberStatusSummary[0],
      },
      preserved: {
        users: userCount[0].count,
        transactions: transactionCount[0].count,
      },
      kittyConfig: kittyConfig[0] || null,
    };
  } catch (error) {
    log.error('Failed to gather statistics: ' + error.message);
    throw error;
  }
}

/**
 * Display statistics in a formatted way
 */
function displayStatistics(stats, title) {
  log.section();
  log.title(title);
  log.section();

  console.log('\n📊 LOAN DATA:');
  log.data('Total Loans', stats.loans.total);
  
  if (stats.loans.byStatus.length > 0) {
    console.log('   Status Breakdown:');
    stats.loans.byStatus.forEach(s => {
      log.data(`     ${s.status}`, s.count);
    });
  }
  
  log.data('Total Principal Disbursed', `KES ${parseFloat(stats.loans.amounts.totalPrincipal).toLocaleString()}`);
  log.data('Total Interest Charged', `KES ${parseFloat(stats.loans.amounts.totalInterest).toLocaleString()}`);
  log.data('Outstanding Principal', `KES ${parseFloat(stats.loans.amounts.outstandingPrincipal).toLocaleString()}`);
  log.data('Outstanding Interest', `KES ${parseFloat(stats.loans.amounts.outstandingInterest).toLocaleString()}`);

  console.log('\n💰 REPAYMENT DATA:');
  log.data('Total Repayment Records', stats.repayments.total);
  log.data('Total Amount Repaid', `KES ${parseFloat(stats.repayments.amounts.totalAmount).toLocaleString()}`);
  log.data('Principal Repaid', `KES ${parseFloat(stats.repayments.amounts.totalPrincipal).toLocaleString()}`);
  log.data('Interest Earned', `KES ${parseFloat(stats.repayments.amounts.totalInterest).toLocaleString()}`);

  console.log('\n📝 AUDIT DATA:');
  log.data('Total History Records', stats.history.total);

  console.log('\n👥 MEMBER STATUS:');
  log.data('Members with Status Records', stats.memberStatus.total);
  if (stats.memberStatus.summary) {
    log.data('Eligible Members', stats.memberStatus.summary.eligibleMembers);
    log.data('Blocked Members', stats.memberStatus.summary.blockedMembers);
    log.data('Total Loans Tracked (Sum)', stats.memberStatus.summary.totalLoansTracked);
  }

  console.log('\n🏦 KITTY CONFIGURATION:');
  if (stats.kittyConfig) {
    log.data('Total Cap (Kitty Balance)', `KES ${parseFloat(stats.kittyConfig.total_cap).toLocaleString()}`);
    log.data('Current Interest Rate', `${(parseFloat(stats.kittyConfig.current_interest_rate) * 100).toFixed(2)}%`);
    log.data('Status', stats.kittyConfig.is_active ? 'Active' : 'Inactive');
  } else {
    log.warning('No active kitty configuration found');
  }

  console.log('\n✅ PRESERVED DATA (Will NOT be deleted):');
  log.data('User Accounts', stats.preserved.users);
  log.data('Member Transactions', stats.preserved.transactions);
}

/**
 * Perform the database reset
 */
async function performReset(transaction) {
  log.info('Starting database reset operations...');

  const deletionResults = {
    loanHistory: 0,
    loanRepayments: 0,
    kittyLoans: 0,
    memberStatusReset: 0,
  };

  // Step 1: Delete loan history (no FK constraints blocking)
  log.info('Step 1: Deleting loan history records...');
  const [historyResult] = await sequelize.query(
    'DELETE FROM loan_history',
    { transaction }
  );
  deletionResults.loanHistory = historyResult.affectedRows || historyResult;
  log.success(`Deleted ${deletionResults.loanHistory} loan history records`);

  // Step 2: Delete loan repayments (has FK to kitty_loan)
  log.info('Step 2: Deleting loan repayment records...');
  const [repaymentResult] = await sequelize.query(
    'DELETE FROM loan_repayment',
    { transaction }
  );
  deletionResults.loanRepayments = repaymentResult.affectedRows || repaymentResult;
  log.success(`Deleted ${deletionResults.loanRepayments} loan repayment records`);

  // Step 3: Delete kitty loans (now safe to delete)
  log.info('Step 3: Deleting kitty loan records...');
  const [loanResult] = await sequelize.query(
    'DELETE FROM kitty_loan',
    { transaction }
  );
  deletionResults.kittyLoans = loanResult.affectedRows || loanResult;
  log.success(`Deleted ${deletionResults.kittyLoans} kitty loan records`);

  // Step 4: Reset member loan status to defaults
  log.info('Step 4: Resetting member loan status to defaults...');
  const [statusResult] = await sequelize.query(`
    UPDATE member_loan_status
    SET 
      is_eligible = 1,
      blocked_until = NULL,
      block_reason = NULL,
      last_payment_behavior = 'GOOD',
      total_loans_taken = 0,
      total_defaults = 0,
      last_default_date = NULL,
      notes = NULL,
      updated_at = NOW()
  `, { transaction });
  deletionResults.memberStatusReset = statusResult.affectedRows || statusResult;
  log.success(`Reset ${deletionResults.memberStatusReset} member status records`);

  return deletionResults;
}

/**
 * Main execution function
 */
async function main() {
  console.log('\n');
  log.section();
  log.title('🧪 KITTY MANAGEMENT - DATABASE RESET SCRIPT');
  log.section();
  console.log('\n');

  if (isDryRun) {
    log.warning('DRY RUN MODE: No changes will be made to the database');
    console.log('');
  }

  try {
    // Test database connection
    log.info('Testing database connection...');
    await sequelize.authenticate();
    log.success('Database connection established');

    // Gather pre-reset statistics
    const beforeStats = await gatherStatistics();
    displayStatistics(beforeStats, '📊 CURRENT DATABASE STATE (BEFORE RESET)');

    // Check if there's any data to reset
    if (beforeStats.loans.total === 0 && beforeStats.repayments.total === 0) {
      console.log('\n');
      log.info('No loan data found. Database is already in a clean state.');
      console.log('');
      return;
    }

    // Display what will happen
    console.log('\n');
    log.section();
    log.title('📋 RESET PLAN');
    log.section();
    console.log('\n🗑️  WILL DELETE:');
    log.data('Loan History Records', beforeStats.history.total);
    log.data('Loan Repayment Records', beforeStats.repayments.total);
    log.data('Kitty Loan Records', beforeStats.loans.total);
    console.log('\n🔄 WILL RESET:');
    log.data('Member Status Records', beforeStats.memberStatus.total + ' (to default values)');
    console.log('\n✅ WILL PRESERVE:');
    log.data('User Accounts', beforeStats.preserved.users);
    log.data('Member Transactions', beforeStats.preserved.transactions);
    log.data('Kitty Balance', beforeStats.kittyConfig ? `KES ${parseFloat(beforeStats.kittyConfig.total_cap).toLocaleString()}` : 'N/A');
    console.log('');

    // Get user confirmation
    if (!isDryRun) {
      console.log('\n');
      log.warning('⚠️  THIS ACTION CANNOT BE UNDONE! ⚠️');
      log.warning('All loan data will be permanently deleted.');
      log.warning('Make sure you have a database backup before proceeding.');
      console.log('');

      const confirmed = await promptConfirmation(
        'Type "YES" (in capital letters) to confirm: '
      );

      if (!confirmed) {
        console.log('\n');
        log.info('Reset cancelled by user.');
        console.log('');
        return;
      }

      // Double confirmation for safety
      console.log('\n');
      const doubleConfirm = await promptConfirmation(
        'Are you ABSOLUTELY sure? Type "YES" again to proceed: '
      );

      if (!doubleConfirm) {
        console.log('\n');
        log.info('Reset cancelled by user.');
        console.log('');
        return;
      }
    }

    // Perform the reset
    console.log('\n');
    log.section();
    log.title(isDryRun ? '🔍 DRY RUN - PREVIEW MODE' : '🚀 EXECUTING RESET');
    log.section();
    console.log('');

    if (isDryRun) {
      log.info('Simulating reset operations (no actual changes)...');
      log.success('Would delete ' + beforeStats.history.total + ' loan history records');
      log.success('Would delete ' + beforeStats.repayments.total + ' loan repayment records');
      log.success('Would delete ' + beforeStats.loans.total + ' kitty loan records');
      log.success('Would reset ' + beforeStats.memberStatus.total + ' member status records');
      console.log('\n');
      log.info('Dry run complete. No changes were made.');
    } else {
      // Execute in a transaction for safety
      const deletionResults = await sequelize.transaction(async (t) => {
        return await performReset(t);
      });

      console.log('\n');
      log.success('Database reset completed successfully!');

      // Gather post-reset statistics
      console.log('\n');
      log.info('Gathering post-reset statistics...');
      const afterStats = await gatherStatistics();
      displayStatistics(afterStats, '📊 DATABASE STATE (AFTER RESET)');

      // Display summary
      console.log('\n');
      log.section();
      log.title('✅ RESET SUMMARY');
      log.section();
      console.log('\n📊 RECORDS PROCESSED:');
      log.data('Loan History Deleted', deletionResults.loanHistory);
      log.data('Loan Repayments Deleted', deletionResults.loanRepayments);
      log.data('Kitty Loans Deleted', deletionResults.kittyLoans);
      log.data('Member Status Reset', deletionResults.memberStatusReset);

      console.log('\n✅ VERIFICATION:');
      log.data('Remaining Loans', afterStats.loans.total + ' (should be 0)');
      log.data('Remaining Repayments', afterStats.repayments.total + ' (should be 0)');
      log.data('Remaining History', afterStats.history.total + ' (should be 0)');
      log.data('Interest Earned', `KES ${parseFloat(afterStats.repayments.amounts.totalInterest).toLocaleString()} (should be 0)`);

      console.log('\n🏦 KITTY STATUS:');
      if (afterStats.kittyConfig) {
        const kittyCap = parseFloat(afterStats.kittyConfig.total_cap);
        log.data('Kitty Balance', `KES ${kittyCap.toLocaleString()} ✅ PRESERVED`);
        log.data('Available for Loans', `KES ${kittyCap.toLocaleString()} (100%)`);
      }

      console.log('\n✅ PRESERVED:');
      log.data('User Accounts', afterStats.preserved.users);
      log.data('Member Transactions', afterStats.preserved.transactions);

      // Final verification
      const allClear = 
        afterStats.loans.total === 0 &&
        afterStats.repayments.total === 0 &&
        afterStats.history.total === 0 &&
        afterStats.preserved.users === beforeStats.preserved.users;

      if (allClear) {
        console.log('\n');
        log.success('✅ ALL CHECKS PASSED - Database is ready for fresh testing!');
      } else {
        console.log('\n');
        log.warning('⚠️  Some verification checks did not pass as expected');
        log.warning('Please review the statistics above');
      }
    }

    console.log('\n');
    log.section();
    console.log('');

  } catch (error) {
    console.log('\n');
    log.error('Reset failed with error:');
    console.error(error);
    console.log('\n');
    log.warning('Database transaction was rolled back - no changes were made');
    console.log('');
    process.exit(1);
  } finally {
    await sequelize.close();
  }
}

// Run the script
main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
