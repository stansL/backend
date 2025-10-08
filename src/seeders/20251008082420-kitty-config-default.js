'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, _Sequelize) {
    // Insert default kitty configuration
    await queryInterface.bulkInsert('kitty_config', [{
      total_cap: 500000.00,
      current_interest_rate: 0.025, // 2.5%
      default_loan_duration_days: 30,
      max_loan_amount: 50000.00,
      grace_period_days: 3,
      default_block_duration_months: 6,
      min_loan_amount: 1000.00,
      allow_early_repayment: true,
      allow_partial_payments: true,
      max_active_loans: 3,
      late_fee_percentage: 5.00,
      require_guarantor: false,
      auto_rollover: false,
      is_active: true,
      created_by: 1, // Assuming admin user has ID 1
      created_at: new Date(),
      updated_at: new Date(),
    }], {});
  },

  async down (queryInterface, _Sequelize) {
    // Remove default kitty configuration
    await queryInterface.bulkDelete('kitty_config', null, {});
  },
};
