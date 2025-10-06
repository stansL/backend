module.exports = {
  async up(queryInterface) {
    // 1. Initialize default kitty configuration (only if doesn't exist)
    const existingConfig = await queryInterface.sequelize.query(
      'SELECT COUNT(*) as count FROM kitty_config WHERE is_active = true',
      { type: queryInterface.sequelize.QueryTypes.SELECT },
    );

    if (existingConfig[0].count === 0) {
      await queryInterface.bulkInsert('kitty_config', [
        {
          total_cap: 1000000.00, // 1M KES cap as suggested in your analysis
          current_interest_rate: 0.025, // 2.5% interest rate
          default_loan_duration_days: 30, // 1 month loans
          max_loan_amount: 100000.00, // 100K KES max per loan
          grace_period_days: 3, // 3 days grace period
          default_block_duration_months: 6, // 6 months blocking for defaulters
          is_active: true,
          created_by: 1, // Assuming admin user ID is 1
          updated_by: 1,
          created_at: new Date(),
          updated_at: new Date(),
        },
      ], {});
    }

    // 2. Create initial member loan status records for existing users (only if they don't exist)
    // Get users without loan status
    const usersWithoutStatus = await queryInterface.sequelize.query(
      `SELECT u.id FROM user u 
       LEFT JOIN member_loan_status mls ON u.id = mls.user_id 
       WHERE u.deleted_at IS NULL AND mls.user_id IS NULL`,
      { type: queryInterface.sequelize.QueryTypes.SELECT },
    );

    // Create loan status for users who don't have it
    const memberLoanStatuses = usersWithoutStatus.map(user => ({
      user_id: user.id,
      is_eligible: true, // All start as eligible
      blocked_until: null,
      block_reason: null,
      last_payment_behavior: 'GOOD',
      total_loans_taken: 0,
      total_defaults: 0,
      last_default_date: null,
      notes: 'Initial setup - eligible for loans',
      updated_by: 1, // Admin
      created_at: new Date(),
      updated_at: new Date(),
    }));

    if (memberLoanStatuses.length > 0) {
      await queryInterface.bulkInsert('member_loan_status', memberLoanStatuses, {});
    }

    // 3. Add new transaction types for loan management (only if they don't exist)
    const existingTransactionTypes = await queryInterface.sequelize.query(
      'SELECT code FROM transaction_type WHERE code IN (?, ?, ?, ?)',
      {
        replacements: ['LOAN_DISBURSEMENT', 'LOAN_PRINCIPAL', 'LOAN_INTEREST', 'LOAN_WRITEOFF'],
        type: queryInterface.sequelize.QueryTypes.SELECT,
      },
    );

    const existingCodes = existingTransactionTypes.map(t => t.code);
    const newTransactionTypes = [];

    // Only add transaction types that don't exist
    if (!existingCodes.includes('LOAN_DISBURSEMENT')) {
      newTransactionTypes.push({
        name: 'Loan Disbursement',
        code: 'LOAN_DISBURSEMENT',
        description: 'Money disbursed as loan from kitty to member',
        category: 'EXPENSE',
        affects_balance: true,
        display_color: '#8b5cf6',
        icon_class: 'pe-7s-cash',
        sort_order: 20,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      });
    }

    if (!existingCodes.includes('LOAN_PRINCIPAL')) {
      newTransactionTypes.push({
        name: 'Loan Principal Repayment',
        code: 'LOAN_PRINCIPAL',
        description: 'Principal amount repayment on kitty loan',
        category: 'INCOME',
        affects_balance: true,
        display_color: '#10b981',
        icon_class: 'pe-7s-credit',
        sort_order: 21,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      });
    }

    if (!existingCodes.includes('LOAN_INTEREST')) {
      newTransactionTypes.push({
        name: 'Loan Interest Payment',
        code: 'LOAN_INTEREST',
        description: 'Interest payment on kitty loan',
        category: 'INCOME',
        affects_balance: true,
        display_color: '#059669',
        icon_class: 'pe-7s-graph1',
        sort_order: 22,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      });
    }

    if (!existingCodes.includes('LOAN_WRITEOFF')) {
      newTransactionTypes.push({
        name: 'Loan Default Write-off',
        code: 'LOAN_WRITEOFF',
        description: 'Loan amount written off due to default',
        category: 'EXPENSE',
        affects_balance: true,
        display_color: '#dc2626',
        icon_class: 'pe-7s-attention',
        sort_order: 23,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      });
    }

    if (newTransactionTypes.length > 0) {
      await queryInterface.bulkInsert('transaction_type', newTransactionTypes, {});
    }
  },

  async down(queryInterface) {
    // Remove in reverse order
    await queryInterface.bulkDelete('transaction_type', {
      code: ['LOAN_DISBURSEMENT', 'LOAN_PRINCIPAL', 'LOAN_INTEREST', 'LOAN_WRITEOFF'],
    }, {});
    
    await queryInterface.bulkDelete('member_loan_status', {}, {});
    await queryInterface.bulkDelete('kitty_config', {}, {});
  },
};