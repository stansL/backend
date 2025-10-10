/**
 * Migration: Add Missing Payment Modes
 * 
 * This migration adds missing payment modes to the payment_mode table:
 * - CHEQUE
 * - MOBILE_MONEY (standardized from MPESA)
 * - OTHER
 * 
 * It also updates the existing MPESA code to MOBILE_MONEY for standardization.
 */

'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      // First, check if MPESA exists and update it to MOBILE_MONEY
      const [mpesaRecords] = await queryInterface.sequelize.query(
        `SELECT id FROM payment_mode WHERE code = 'MPESA'`,
        { transaction }
      );

      if (mpesaRecords.length > 0) {
        // Update MPESA to MOBILE_MONEY
        await queryInterface.sequelize.query(
          `UPDATE payment_mode SET code = 'MOBILE_MONEY', name = 'Mobile Money' WHERE code = 'MPESA'`,
          { transaction }
        );
        console.log('Updated MPESA to MOBILE_MONEY');
      }

      // Check if BANK exists and update it to BANK_TRANSFER
      const [bankRecords] = await queryInterface.sequelize.query(
        `SELECT id FROM payment_mode WHERE code = 'BANK'`,
        { transaction }
      );

      if (bankRecords.length > 0) {
        await queryInterface.sequelize.query(
          `UPDATE payment_mode SET code = 'BANK_TRANSFER' WHERE code = 'BANK'`,
          { transaction }
        );
        console.log('Updated BANK to BANK_TRANSFER');
      }

      // Get the next sort_order
      const [sortOrderResult] = await queryInterface.sequelize.query(
        `SELECT COALESCE(MAX(sort_order), 0) + 1 as next_sort_order FROM payment_mode`,
        { transaction }
      );
      let nextSortOrder = sortOrderResult[0].next_sort_order;

      // Add CHEQUE if it doesn't exist
      const [chequeRecords] = await queryInterface.sequelize.query(
        `SELECT id FROM payment_mode WHERE code = 'CHEQUE'`,
        { transaction }
      );

      if (chequeRecords.length === 0) {
        await queryInterface.bulkInsert('payment_mode', [{
          name: 'Cheque',
          code: 'CHEQUE',
          description: 'Payment via cheque',
          display_color: '#f59e0b',
          icon_class: 'pe-7s-note2',
          sort_order: nextSortOrder++,
          is_active: 1,
          created_at: new Date(),
          updated_at: new Date()
        }], { transaction });
        console.log('Added CHEQUE payment mode');
      }

      // Add OTHER if it doesn't exist
      const [otherRecords] = await queryInterface.sequelize.query(
        `SELECT id FROM payment_mode WHERE code = 'OTHER'`,
        { transaction }
      );

      if (otherRecords.length === 0) {
        await queryInterface.bulkInsert('payment_mode', [{
          name: 'Other',
          code: 'OTHER',
          description: 'Other payment methods',
          display_color: '#6b7280',
          icon_class: 'pe-7s-more',
          sort_order: nextSortOrder++,
          is_active: 1,
          created_at: new Date(),
          updated_at: new Date()
        }], { transaction });
        console.log('Added OTHER payment mode');
      }

      await transaction.commit();
      console.log('Migration completed successfully');
    } catch (error) {
      await transaction.rollback();
      console.error('Migration failed:', error);
      throw error;
    }
  },

  async down(queryInterface, Sequelize) {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      // Revert MOBILE_MONEY back to MPESA
      await queryInterface.sequelize.query(
        `UPDATE payment_mode SET code = 'MPESA', name = 'M-Pesa' WHERE code = 'MOBILE_MONEY'`,
        { transaction }
      );

      // Revert BANK_TRANSFER back to BANK
      await queryInterface.sequelize.query(
        `UPDATE payment_mode SET code = 'BANK' WHERE code = 'BANK_TRANSFER'`,
        { transaction }
      );

      // Remove CHEQUE and OTHER
      await queryInterface.sequelize.query(
        `DELETE FROM payment_mode WHERE code IN ('CHEQUE', 'OTHER')`,
        { transaction }
      );

      await transaction.commit();
      console.log('Rollback completed successfully');
    } catch (error) {
      await transaction.rollback();
      console.error('Rollback failed:', error);
      throw error;
    }
  }
};
