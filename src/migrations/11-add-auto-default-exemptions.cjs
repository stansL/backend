'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      // Add exempt_from_auto_default to member_loan_status
      await queryInterface.addColumn('member_loan_status', 'exempt_from_auto_default', {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'If true, member is excluded from automated defaulting',
      }, { transaction });

      // Add exempt_from_auto_default to kitty_loan
      await queryInterface.addColumn('kitty_loan', 'exempt_from_auto_default', {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'If true, loan is excluded from automated defaulting',
      }, { transaction });

      // Modify status enum to include PENDING_DEFAULT
      await queryInterface.sequelize.query(`
        ALTER TABLE kitty_loan 
        MODIFY COLUMN status ENUM(
          'ACTIVE', 
          'PARTIALLY_PAID', 
          'ROLLED_OVER', 
          'PENDING_DEFAULT', 
          'COMPLETED', 
          'DEFAULTED', 
          'WRITTEN_OFF'
        ) NOT NULL DEFAULT 'ACTIVE'
      `, { transaction });

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  async down(queryInterface, _Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      // Remove exempt_from_auto_default from member_loan_status
      await queryInterface.removeColumn('member_loan_status', 'exempt_from_auto_default', { transaction });

      // Remove exempt_from_auto_default from kitty_loan
      await queryInterface.removeColumn('kitty_loan', 'exempt_from_auto_default', { transaction });

      // Restore original status enum (remove PENDING_DEFAULT)
      await queryInterface.sequelize.query(`
        ALTER TABLE kitty_loan 
        MODIFY COLUMN status ENUM(
          'ACTIVE', 
          'PARTIALLY_PAID', 
          'ROLLED_OVER', 
          'COMPLETED', 
          'DEFAULTED', 
          'WRITTEN_OFF'
        ) NOT NULL DEFAULT 'ACTIVE'
      `, { transaction });

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },
};
