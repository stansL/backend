'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      // Add new fields to kitty_config table (using snake_case for database columns)
      await queryInterface.addColumn('kitty_config', 'min_loan_amount', {
        type: Sequelize.DECIMAL(15, 2),
        allowNull: true,
        defaultValue: 1000.00,
        comment: 'Minimum loan amount allowed',
      }, { transaction });

      await queryInterface.addColumn('kitty_config', 'allow_early_repayment', {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        comment: 'Allow early loan repayment',
      }, { transaction });

      await queryInterface.addColumn('kitty_config', 'allow_partial_payments', {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        comment: 'Allow partial loan payments',
      }, { transaction });

      await queryInterface.addColumn('kitty_config', 'max_active_loans', {
        type: Sequelize.INTEGER,
        allowNull: true,
        defaultValue: 3,
        comment: 'Maximum active loans per member',
      }, { transaction });

      await queryInterface.addColumn('kitty_config', 'late_fee_percentage', {
        type: Sequelize.DECIMAL(5, 2),
        allowNull: true,
        defaultValue: 5.00,
        comment: 'Late fee percentage per month',
      }, { transaction });

      await queryInterface.addColumn('kitty_config', 'require_guarantor', {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Require guarantor for loans',
      }, { transaction });

      await queryInterface.addColumn('kitty_config', 'auto_rollover', {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Auto rollover unpaid loans',
      }, { transaction });

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  down: async (queryInterface, _Sequelize) => {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      // Remove new columns from kitty_config (using snake_case column names)
      await queryInterface.removeColumn('kitty_config', 'auto_rollover', { transaction });
      await queryInterface.removeColumn('kitty_config', 'require_guarantor', { transaction });
      await queryInterface.removeColumn('kitty_config', 'late_fee_percentage', { transaction });
      await queryInterface.removeColumn('kitty_config', 'max_active_loans', { transaction });
      await queryInterface.removeColumn('kitty_config', 'allow_partial_payments', { transaction });
      await queryInterface.removeColumn('kitty_config', 'allow_early_repayment', { transaction });
      await queryInterface.removeColumn('kitty_config', 'min_loan_amount', { transaction });

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },
};