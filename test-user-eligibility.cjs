/**
 * Test script to diagnose eligibility contradiction issue
 * Run: node test-user-eligibility.cjs
 */

const { Sequelize, DataTypes, Op } = require('sequelize');
require('dotenv').config();

// Initialize Sequelize
const sequelize = new Sequelize(
  process.env.DB_NAME || 'decasoft_db',
  process.env.DB_USER || 'root',
  process.env.DB_PASSWORD || '',
  {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',
    logging: false,
  }
);

async function testUserEligibility() {
  try {
    console.log('\n🔍 ELIGIBILITY CONTRADICTION DIAGNOSTIC TOOL\n');
    console.log('='.repeat(60));

    // Prompt for user ID (or use a default test user)
    const userId = process.argv[2] || null;
    
    if (!userId) {
      console.log('\n❌ Usage: node test-user-eligibility.cjs <userId>');
      console.log('   Example: node test-user-eligibility.cjs 5\n');
      process.exit(1);
    }

    console.log(`\n📋 Checking User ID: ${userId}\n`);

    // Query 1: Check MemberLoanStatus
    console.log('1️⃣  MEMBER LOAN STATUS:');
    console.log('-'.repeat(60));
    
    const [memberStatus] = await sequelize.query(`
      SELECT 
        userId,
        totalLoansTaken,
        totalLoansRepaid,
        isBlocked,
        blockReason,
        blockedUntil,
        lastPaymentBehavior,
        consecutiveLatePayments,
        lastPaymentDate,
        createdAt,
        updatedAt
      FROM MemberLoanStatus
      WHERE userId = ?
    `, {
      replacements: [userId],
      type: Sequelize.QueryTypes.SELECT
    });

    if (!memberStatus || memberStatus.length === 0) {
      console.log('   ❌ No MemberLoanStatus record found');
    } else {
      const status = memberStatus[0];
      console.log(`   User ID:              ${status.userId}`);
      console.log(`   Total Loans Taken:    ${status.totalLoansTaken}`);
      console.log(`   Total Loans Repaid:   ${status.totalLoansRepaid}`);
      console.log(`   Is Blocked:           ${status.isBlocked ? '🔴 YES' : '✅ NO'}`);
      console.log(`   Block Reason:         ${status.blockReason || 'N/A'}`);
      console.log(`   Blocked Until:        ${status.blockedUntil || 'N/A'}`);
      console.log(`   Payment Behavior:     ${status.lastPaymentBehavior || 'N/A'}`);
      console.log(`   Late Payments:        ${status.consecutiveLatePayments || 0}`);
      console.log(`   Last Payment Date:    ${status.lastPaymentDate || 'N/A'}`);
    }

    // Query 2: Check Loan Summary
    console.log('\n2️⃣  LOAN SUMMARY:');
    console.log('-'.repeat(60));
    
    const [loanSummary] = await sequelize.query(`
      SELECT 
        COUNT(*) as totalLoans,
        SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END) as completedLoans,
        SUM(CASE WHEN status IN ('ACTIVE', 'APPROVED', 'DISBURSED', 'PENDING') THEN 1 ELSE 0 END) as activeLoans,
        SUM(CASE WHEN status = 'OVERDUE' THEN 1 ELSE 0 END) as overdueLoans,
        SUM(CASE WHEN status = 'DEFAULTED' THEN 1 ELSE 0 END) as defaultedLoans,
        SUM(loanAmount) as totalBorrowed,
        SUM(CASE WHEN loanAmount IS NULL OR loanAmount = 0 THEN 1 ELSE 0 END) as loansWithZeroAmount
      FROM KittyLoans
      WHERE userId = ?
    `, {
      replacements: [userId],
      type: Sequelize.QueryTypes.SELECT
    });

    const summary = loanSummary[0];
    console.log(`   Total Loans:          ${summary.totalLoans}`);
    console.log(`   Completed:            ${summary.completedLoans}`);
    console.log(`   Active:               ${summary.activeLoans}`);
    console.log(`   Overdue:              ${summary.overdueLoans}`);
    console.log(`   Defaulted:            ${summary.defaultedLoans}`);
    console.log(`   Total Borrowed:       KES ${parseFloat(summary.totalBorrowed || 0).toLocaleString()}`);
    console.log(`   Loans with 0 Amount:  ${summary.loansWithZeroAmount > 0 ? '🔴 ' + summary.loansWithZeroAmount : '✅ 0'}`);

    // Query 3: Check Repayments
    console.log('\n3️⃣  REPAYMENT SUMMARY:');
    console.log('-'.repeat(60));
    
    const [repaymentSummary] = await sequelize.query(`
      SELECT 
        COUNT(*) as totalRepayments,
        SUM(amount) as totalRepaid
      FROM LoanRepayments
      WHERE userId = ?
    `, {
      replacements: [userId],
      type: Sequelize.QueryTypes.SELECT
    });

    const repayments = repaymentSummary[0];
    console.log(`   Total Repayments:     ${repayments.totalRepayments}`);
    console.log(`   Total Repaid:         KES ${parseFloat(repayments.totalRepaid || 0).toLocaleString()}`);

    // Calculate repayment rate
    const totalBorrowed = parseFloat(summary.totalBorrowed || 0);
    const totalRepaid = parseFloat(repayments.totalRepaid || 0);
    const repaymentRate = totalBorrowed > 0 ? (totalRepaid / totalBorrowed) * 100 : 0;
    
    console.log(`   Repayment Rate:       ${repaymentRate.toFixed(2)}%`);

    // Query 4: Check for data issues
    console.log('\n4️⃣  DATA INTEGRITY CHECKS:');
    console.log('-'.repeat(60));

    let issuesFound = false;

    // Check for repayments > borrowed
    if (totalRepaid > 0 && totalBorrowed === 0) {
      console.log('   🔴 ISSUE: Total repaid > 0 but total borrowed = 0');
      console.log('      → Loan amounts are NULL or 0 (data corruption)');
      issuesFound = true;
    }

    // Check for orphaned repayments
    const [orphanedRepayments] = await sequelize.query(`
      SELECT COUNT(*) as count
      FROM LoanRepayments lr
      LEFT JOIN KittyLoans kl ON kl.id = lr.loanId
      WHERE lr.userId = ? AND kl.id IS NULL
    `, {
      replacements: [userId],
      type: Sequelize.QueryTypes.SELECT
    });

    if (orphanedRepayments[0].count > 0) {
      console.log(`   🔴 ISSUE: ${orphanedRepayments[0].count} orphaned repayment(s)`);
      console.log('      → Repayments exist without associated loans');
      issuesFound = true;
    }

    // Check if MLS is out of sync
    if (memberStatus && memberStatus.length > 0) {
      const mls = memberStatus[0];
      if (mls.totalLoansTaken !== summary.totalLoans) {
        console.log(`   🔴 ISSUE: MemberLoanStatus out of sync`);
        console.log(`      → MLS shows ${mls.totalLoansTaken} loans, actual: ${summary.totalLoans}`);
        issuesFound = true;
      }
    }

    // Check if blocked but past unblock date
    if (memberStatus && memberStatus.length > 0) {
      const mls = memberStatus[0];
      if (mls.isBlocked && mls.blockedUntil && new Date(mls.blockedUntil) < new Date()) {
        console.log(`   🔴 ISSUE: User blocked past unblock date`);
        console.log(`      → Blocked until ${mls.blockedUntil} (expired)`);
        issuesFound = true;
      }
    }

    if (!issuesFound) {
      console.log('   ✅ No data integrity issues detected');
    }

    // Query 5: Detailed loan list
    console.log('\n5️⃣  LOAN DETAILS:');
    console.log('-'.repeat(60));
    
    const loans = await sequelize.query(`
      SELECT 
        kl.id,
        kl.loanAmount,
        kl.status,
        kl.createdAt,
        COALESCE(SUM(lr.amount), 0) as totalRepaid
      FROM KittyLoans kl
      LEFT JOIN LoanRepayments lr ON lr.loanId = kl.id
      WHERE kl.userId = ?
      GROUP BY kl.id
      ORDER BY kl.createdAt DESC
      LIMIT 10
    `, {
      replacements: [userId],
      type: Sequelize.QueryTypes.SELECT
    });

    if (loans[0].length === 0) {
      console.log('   No loans found');
    } else {
      loans[0].forEach((loan, idx) => {
        const loanAmount = parseFloat(loan.loanAmount || 0);
        const loanRepaid = parseFloat(loan.totalRepaid || 0);
        const loanRate = loanAmount > 0 ? (loanRepaid / loanAmount) * 100 : 0;
        
        console.log(`\n   Loan #${idx + 1}:`);
        console.log(`      ID:             ${loan.id}`);
        console.log(`      Amount:         KES ${loanAmount.toLocaleString()} ${loanAmount === 0 ? '🔴' : ''}`);
        console.log(`      Status:         ${loan.status}`);
        console.log(`      Repaid:         KES ${loanRepaid.toLocaleString()}`);
        console.log(`      Repayment:      ${loanRate.toFixed(1)}%`);
        console.log(`      Date:           ${loan.createdAt}`);
      });
    }

    // DIAGNOSIS
    console.log('\n' + '='.repeat(60));
    console.log('🔬 DIAGNOSIS:');
    console.log('='.repeat(60));

    if (memberStatus && memberStatus.length > 0 && memberStatus[0].isBlocked) {
      console.log('\n✅ EXPECTED BEHAVIOR:');
      console.log('   - User is BLOCKED');
      console.log('   - Eligibility score = 0 is CORRECT');
      console.log('   - Admin can still create loans (override)');
      console.log('   - User cannot self-apply');
      console.log('\n🔧 RECOMMENDATION:');
      console.log('   - Review block reason: ' + memberStatus[0].blockReason);
      console.log('   - If block expired, unblock user manually');
      console.log('   - Frontend should show block reason, not "All factors positive"');
    } else if (memberStatus && memberStatus.length > 0 && memberStatus[0].lastPaymentBehavior === 'DEFAULTED') {
      console.log('\n✅ EXPECTED BEHAVIOR:');
      console.log('   - User has DEFAULTED payment history');
      console.log('   - Eligibility score = 0 is CORRECT');
      console.log('   - Admin can still create loans (override)');
      console.log('\n🔧 RECOMMENDATION:');
      console.log('   - User needs to clear defaulted status');
      console.log('   - Review payment behavior and update if resolved');
    } else if (totalRepaid > 0 && totalBorrowed === 0) {
      console.log('\n❌ DATA CORRUPTION DETECTED:');
      console.log('   - Repayments exist but loanAmount = 0');
      console.log('   - This causes 0% repayment rate');
      console.log('   - May also cause 0 eligibility score');
      console.log('\n🔧 RECOMMENDATION:');
      console.log('   - Check loan records for NULL/0 loanAmount values');
      console.log('   - Restore correct loan amounts from backup');
      console.log('   - Or recalculate from repayment data');
      console.log('   - Update MemberLoanStatus after fixing');
    } else if (summary.activeLoans > 0) {
      console.log('\n✅ EXPECTED BEHAVIOR:');
      console.log('   - User has active loan(s)');
      console.log('   - Cannot apply for new loan (system allows 1 at a time)');
      console.log('   - Admin can still create loans (override)');
      console.log('\n🔧 RECOMMENDATION:');
      console.log('   - This is working as designed');
      console.log('   - User must complete current loan before applying again');
    } else {
      console.log('\n⚠️  UNCLEAR ISSUE:');
      console.log('   - No obvious blocking factors found');
      console.log('   - May need to check calculation logic');
      console.log('   - Review logs for calculation details');
    }

    console.log('\n' + '='.repeat(60) + '\n');

  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error(error);
  } finally {
    await sequelize.close();
  }
}

// Run the test
testUserEligibility();
