/**
 * Migration: Add performance indexes for loan creation
 * 
 * This migration adds critical indexes to improve loan creation performance
 * and reduce lock contention.
 * 
 * Created: 2025-10-09
 */

'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const transaction = await queryInterface.sequelize.transaction();

    try {
      console.log('Adding performance indexes for loan creation...');

      // 1. Index for counting active loans per user
      // Used in: checkEligibilityUnderLock() -> KittyLoan.count()
      console.log('Creating idx_kitty_loans_user_status...');
      await queryInterface.addIndex('kitty_loan', ['user_id', 'status'], {
        name: 'idx_kitty_loans_user_status',
        transaction,
      });

      // 2. Composite index for calculating total outstanding principal
      // Used in: createLoanAtomic() -> KittyLoan.sum('outstanding_principal')
      console.log('Creating idx_kitty_loans_status_outstanding...');
      await queryInterface.addIndex(
        'kitty_loan',
        ['status', 'outstanding_principal'],
        {
          name: 'idx_kitty_loans_status_outstanding',
          transaction,
        }
      );

      // 3. Index for member status lookups with pessimistic locking
      // Used in: createLoanAtomic() -> MemberLoanStatus.findOne() with FOR UPDATE
      console.log('Creating idx_member_loan_status_user_id...');
      await queryInterface.addIndex('member_loan_status', ['user_id'], {
        name: 'idx_member_loan_status_user_id',
        unique: true, // Ensure one record per user
        transaction,
      });

      // 4. Index for loan history queries by loan_id
      // Used in: Post-transaction audit logging and reporting
      console.log('Creating idx_loan_history_loan_id...');
      await queryInterface.addIndex('loan_history', ['loan_id', 'created_at'], {
        name: 'idx_loan_history_loan_id',
        transaction,
      });

      // 5. Index for finding blocked members
      // Used in: checkEligibilityUnderLock() -> memberStatus.blocked_until check
      console.log('Creating idx_member_loan_status_blocked_until...');
      await queryInterface.addIndex('member_loan_status', ['blocked_until'], {
        name: 'idx_member_loan_status_blocked_until',
        where: {
          blocked_until: {
            [Sequelize.Op.ne]: null,
          },
        },
        transaction,
      });

      // 6. Index for loan_id lookups (frequently used in associations)
      console.log('Creating idx_kitty_loans_loan_id...');
      await queryInterface.addIndex('kitty_loan', ['loan_id'], {
        name: 'idx_kitty_loans_loan_id',
        unique: true, // Ensure loan_id uniqueness
        transaction,
      });

      // 7. Index for active kitty config lookups
      console.log('Creating idx_kitty_config_active...');
      await queryInterface.addIndex('kitty_config', ['is_active'], {
        name: 'idx_kitty_config_active',
        where: {
          is_active: true,
        },
        transaction,
      });

      await transaction.commit();
      console.log('✓ All performance indexes created successfully');
    } catch (error) {
      await transaction.rollback();
      console.error('✗ Failed to create indexes:', error);
      throw error;
    }
  },

  down: async (queryInterface, Sequelize) => {
    const transaction = await queryInterface.sequelize.transaction();

    try {
      console.log('Removing performance indexes...');

      // Remove indexes in reverse order
      await queryInterface.removeIndex(
        'kitty_config',
        'idx_kitty_config_active',
        { transaction }
      );

      await queryInterface.removeIndex(
        'kitty_loan',
        'idx_kitty_loans_loan_id',
        { transaction }
      );

      await queryInterface.removeIndex(
        'member_loan_status',
        'idx_member_loan_status_blocked_until',
        { transaction }
      );

      await queryInterface.removeIndex(
        'loan_history',
        'idx_loan_history_loan_id',
        { transaction }
      );

      await queryInterface.removeIndex(
        'member_loan_status',
        'idx_member_loan_status_user_id',
        { transaction }
      );

      await queryInterface.removeIndex(
        'kitty_loan',
        'idx_kitty_loans_status_outstanding',
        { transaction }
      );

      await queryInterface.removeIndex(
        'kitty_loan',
        'idx_kitty_loans_user_status',
        { transaction }
      );

      await transaction.commit();
      console.log('✓ All indexes removed successfully');
    } catch (error) {
      await transaction.rollback();
      console.error('✗ Failed to remove indexes:', error);
      throw error;
    }
  },
};
