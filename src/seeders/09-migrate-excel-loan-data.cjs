module.exports = {
  async up(queryInterface) {
    // This seeder would be used to migrate existing loan data from Excel
    // Based on the attached Excel data snapshot, we'll create sample loans
    
    // Sample loan data based on the Excel structure you provided
    const sampleLoans = [
      {
        loan_id: 'KL_MIGRATE_001',
        user_id: 7, // Kevin
        principal_amount: 5000.00,
        interest_rate: 0.025,
        interest_amount: 125.00,
        total_amount_due: 5125.00,
        outstanding_principal: 0.00, // Paid off
        outstanding_interest: 0.00,
        total_paid: 5125.00,
        disbursement_date: '2024-07-15',
        due_date: '2024-08-15',
        current_due_date: '2024-08-15',
        status: 'COMPLETED',
        completion_date: '2024-07-09', // Paid early
        rollover_count: 0,
        is_rollover_eligible: false,
        disbursed_by: 1, // Admin
        approved_by: 1,
        notes: 'Migrated from Excel - Paid on time',
        created_at: '2024-07-15 10:00:00',
        updated_at: '2024-07-09 14:30:00',
      },
      {
        loan_id: 'KL_MIGRATE_002',
        user_id: 10, // Stanislaus
        principal_amount: 25000.00,
        interest_rate: 0.025,
        interest_amount: 625.00,
        total_amount_due: 25625.00,
        outstanding_principal: 0.00,
        outstanding_interest: 0.00,
        total_paid: 25625.00,
        disbursement_date: '2024-07-18',
        due_date: '2024-08-18',
        current_due_date: '2024-08-18',
        status: 'COMPLETED',
        completion_date: '2024-08-18',
        rollover_count: 0,
        is_rollover_eligible: false,
        disbursed_by: 1,
        approved_by: 1,
        notes: 'Migrated from Excel - Paid on due date',
        created_at: '2024-07-18 09:15:00',
        updated_at: '2024-08-18 16:45:00',
      },
      {
        loan_id: 'KL_MIGRATE_003',
        user_id: 7, // Kevin (another loan)
        principal_amount: 5000.00,
        interest_rate: 0.025,
        interest_amount: 125.00,
        total_amount_due: 5125.00,
        outstanding_principal: 0.00,
        outstanding_interest: 0.00,
        total_paid: 5125.00,
        disbursement_date: '2024-08-15',
        due_date: '2024-09-15',
        current_due_date: '2024-09-15',
        status: 'COMPLETED',
        completion_date: '2024-09-09',
        rollover_count: 0,
        is_rollover_eligible: false,
        disbursed_by: 1,
        approved_by: 1,
        notes: 'Migrated from Excel - Second loan, paid early',
        created_at: '2024-08-15 11:30:00',
        updated_at: '2024-09-09 10:20:00',
      },
      {
        loan_id: 'KL_MIGRATE_004',
        user_id: 5, // Erick
        principal_amount: 23000.00,
        interest_rate: 0.025,
        interest_amount: 575.00,
        total_amount_due: 23575.00,
        outstanding_principal: 0.00,
        outstanding_interest: 0.00,
        total_paid: 23575.00,
        disbursement_date: '2024-09-16',
        due_date: '2024-10-16',
        current_due_date: '2024-10-16',
        status: 'COMPLETED',
        completion_date: '2024-10-16',
        rollover_count: 0,
        is_rollover_eligible: false,
        disbursed_by: 1,
        approved_by: 1,
        notes: 'Migrated from Excel - Paid on due date',
        created_at: '2024-09-16 08:45:00',
        updated_at: '2024-10-16 17:30:00',
      },
      {
        loan_id: 'KL_MIGRATE_005',
        user_id: 9, // George  
        principal_amount: 2625.00,
        interest_rate: 0.025,
        interest_amount: 65.63,
        total_amount_due: 2690.63,
        outstanding_principal: 0.00,
        outstanding_interest: 0.00,
        total_paid: 2690.63,
        disbursement_date: '2024-09-16',
        due_date: '2024-10-16',
        current_due_date: '2024-10-16',
        status: 'COMPLETED',
        completion_date: '2024-10-25', // Paid late but within grace period
        rollover_count: 0,
        is_rollover_eligible: false,
        disbursed_by: 1,
        approved_by: 1,
        notes: 'Migrated from Excel - Paid 9 days late',
        created_at: '2024-09-16 14:20:00',
        updated_at: '2024-10-25 12:15:00',
      },
      // Sample of overdue/active loans
      {
        loan_id: 'KL_MIGRATE_006',
        user_id: 10, // Stanislaus (new loan)
        principal_amount: 5500.00,
        interest_rate: 0.025,
        interest_amount: 137.50,
        total_amount_due: 5637.50,
        outstanding_principal: 2500.00, // Partially paid
        outstanding_interest: 0.00, // Interest paid (eligible for rollover)
        total_paid: 3137.50,
        disbursement_date: '2024-11-08',
        due_date: '2024-12-08',
        current_due_date: '2024-12-08',
        status: 'PARTIALLY_PAID',
        rollover_count: 0,
        is_rollover_eligible: true, // Interest paid
        disbursed_by: 1,
        approved_by: 1,
        notes: 'Migrated from Excel - Partially paid, interest cleared',
        created_at: '2024-11-08 10:30:00',
        updated_at: '2024-12-05 14:20:00',
      },
    ];

    // Insert migrated loans
    if (sampleLoans.length > 0) {
      await queryInterface.bulkInsert('kitty_loan', sampleLoans, {});
    }

    // Create corresponding repayment records for completed loans
    const repaymentRecords = [
      // Kevin's first loan - full payment
      {
        repayment_id: 'REP_MIGRATE_001',
        loan_id: 1, // KL_MIGRATE_001
        user_id: 7,
        amount: 5125.00,
        principal_portion: 5000.00,
        interest_portion: 125.00,
        payment_date: '2024-07-09 14:30:00',
        payment_method: 'MOBILE_MONEY',
        reference_number: 'PH12345678',
        receipt_number: 'RCP001',
        status: 'CONFIRMED',
        processed_by: 1,
        notes: 'Full payment - early settlement',
        created_at: '2024-07-09 14:30:00',
        updated_at: '2024-07-09 14:30:00',
      },
      // Stanislaus's first loan - full payment
      {
        repayment_id: 'REP_MIGRATE_002',
        loan_id: 2, // KL_MIGRATE_002
        user_id: 10,
        amount: 25625.00,
        principal_portion: 25000.00,
        interest_portion: 625.00,
        payment_date: '2024-08-18 16:45:00',
        payment_method: 'BANK_TRANSFER',
        reference_number: 'BT87654321',
        receipt_number: 'RCP002',
        status: 'CONFIRMED',
        processed_by: 1,
        notes: 'Full payment on due date',
        created_at: '2024-08-18 16:45:00',
        updated_at: '2024-08-18 16:45:00',
      },
      // Kevin's second loan - full payment
      {
        repayment_id: 'REP_MIGRATE_003',
        loan_id: 3, // KL_MIGRATE_003
        user_id: 7,
        amount: 5125.00,
        principal_portion: 5000.00,
        interest_portion: 125.00,
        payment_date: '2024-09-09 10:20:00',
        payment_method: 'MOBILE_MONEY',
        reference_number: 'PH23456789',
        receipt_number: 'RCP003',
        status: 'CONFIRMED',
        processed_by: 1,
        notes: 'Second loan - paid early',
        created_at: '2024-09-09 10:20:00',
        updated_at: '2024-09-09 10:20:00',
      },
      // Erick's loan - full payment
      {
        repayment_id: 'REP_MIGRATE_004',
        loan_id: 4, // KL_MIGRATE_004
        user_id: 5,
        amount: 23575.00,
        principal_portion: 23000.00,
        interest_portion: 575.00,
        payment_date: '2024-10-16 17:30:00',
        payment_method: 'CASH',
        receipt_number: 'RCP004',
        status: 'CONFIRMED',
        processed_by: 1,
        notes: 'Full payment on due date',
        created_at: '2024-10-16 17:30:00',
        updated_at: '2024-10-16 17:30:00',
      },
      // George's loan - late payment
      {
        repayment_id: 'REP_MIGRATE_005',
        loan_id: 5, // KL_MIGRATE_005
        user_id: 9,
        amount: 2690.63,
        principal_portion: 2625.00,
        interest_portion: 65.63,
        payment_date: '2024-10-25 12:15:00',
        payment_method: 'MOBILE_MONEY',
        reference_number: 'PH34567890',
        receipt_number: 'RCP005',
        status: 'CONFIRMED',
        processed_by: 1,
        notes: 'Late payment - 9 days overdue',
        created_at: '2024-10-25 12:15:00',
        updated_at: '2024-10-25 12:15:00',
      },
      // Stanislaus's current loan - partial payments
      {
        repayment_id: 'REP_MIGRATE_006A',
        loan_id: 6, // KL_MIGRATE_006
        user_id: 10,
        amount: 137.50,
        principal_portion: 0.00,
        interest_portion: 137.50,
        payment_date: '2024-11-20 09:30:00',
        payment_method: 'MOBILE_MONEY',
        reference_number: 'PH45678901',
        receipt_number: 'RCP006A',
        status: 'CONFIRMED',
        processed_by: 1,
        notes: 'Interest payment only',
        created_at: '2024-11-20 09:30:00',
        updated_at: '2024-11-20 09:30:00',
      },
      {
        repayment_id: 'REP_MIGRATE_006B',
        loan_id: 6, // KL_MIGRATE_006
        user_id: 10,
        amount: 3000.00,
        principal_portion: 3000.00,
        interest_portion: 0.00,
        payment_date: '2024-12-05 14:20:00',
        payment_method: 'BANK_TRANSFER',
        reference_number: 'BT98765432',
        receipt_number: 'RCP006B',
        status: 'CONFIRMED',
        processed_by: 1,
        notes: 'Partial principal payment',
        created_at: '2024-12-05 14:20:00',
        updated_at: '2024-12-05 14:20:00',
      },
    ];

    // Insert repayment records
    if (repaymentRecords.length > 0) {
      await queryInterface.bulkInsert('loan_repayment', repaymentRecords, {});
    }

    // Create loan history entries for key events
    const historyRecords = [
      // Loan creations
      { loan_id: 1, action: 'CREATED', description: 'Loan created - migrated from Excel', performed_by: 1, created_at: '2024-07-15 10:00:00' },
      { loan_id: 1, action: 'DISBURSED', description: 'Loan disbursed - 5000.00 KES', amount_involved: 5000.00, performed_by: 1, created_at: '2024-07-15 10:05:00' },
      { loan_id: 1, action: 'PAYMENT_RECEIVED', description: 'Full payment received - 5125.00 KES', amount_involved: 5125.00, performed_by: 1, created_at: '2024-07-09 14:30:00' },
      { loan_id: 1, action: 'COMPLETED', description: 'Loan fully repaid and completed', performed_by: 1, created_at: '2024-07-09 14:35:00' },
      
      { loan_id: 2, action: 'CREATED', description: 'Loan created - migrated from Excel', performed_by: 1, created_at: '2024-07-18 09:15:00' },
      { loan_id: 2, action: 'DISBURSED', description: 'Loan disbursed - 25000.00 KES', amount_involved: 25000.00, performed_by: 1, created_at: '2024-07-18 09:20:00' },
      { loan_id: 2, action: 'PAYMENT_RECEIVED', description: 'Full payment received - 25625.00 KES', amount_involved: 25625.00, performed_by: 1, created_at: '2024-08-18 16:45:00' },
      { loan_id: 2, action: 'COMPLETED', description: 'Loan fully repaid and completed', performed_by: 1, created_at: '2024-08-18 16:50:00' },
      
      { loan_id: 6, action: 'CREATED', description: 'Loan created - migrated from Excel', performed_by: 1, created_at: '2024-11-08 10:30:00' },
      { loan_id: 6, action: 'DISBURSED', description: 'Loan disbursed - 5500.00 KES', amount_involved: 5500.00, performed_by: 1, created_at: '2024-11-08 10:35:00' },
      { loan_id: 6, action: 'PAYMENT_RECEIVED', description: 'Interest payment received - 137.50 KES', amount_involved: 137.50, performed_by: 1, created_at: '2024-11-20 09:30:00' },
      { loan_id: 6, action: 'PAYMENT_RECEIVED', description: 'Partial principal payment - 3000.00 KES', amount_involved: 3000.00, performed_by: 1, created_at: '2024-12-05 14:20:00' },
    ];

    if (historyRecords.length > 0) {
      await queryInterface.bulkInsert('loan_history', historyRecords, {});
    }

    // Update member loan status based on history
    const memberUpdates = [
      // Kevin - 2 successful loans
      {
        user_id: 7,
        total_loans_taken: 2,
        last_payment_behavior: 'EXCELLENT', // Paid early both times
        notes: 'Excellent payment history - always pays early',
      },
      // Stanislaus - 1 completed, 1 active
      {
        user_id: 10,
        total_loans_taken: 2,
        last_payment_behavior: 'GOOD', // Current loan being paid
        notes: 'Good payment history - currently has active loan',
      },
      // Erick - 1 successful loan
      {
        user_id: 5,
        total_loans_taken: 1,
        last_payment_behavior: 'GOOD', // Paid on time
        notes: 'Good payment record - paid on due date',
      },
      // George - 1 late payment
      {
        user_id: 9,
        total_loans_taken: 1,
        last_payment_behavior: 'AVERAGE', // Paid late
        notes: 'Paid 9 days late but within grace period',
      },
    ];

    // Update member loan statuses
    for (const update of memberUpdates) {
      await queryInterface.sequelize.query(
        `UPDATE member_loan_status 
         SET total_loans_taken = :totalLoans, 
             last_payment_behavior = :behavior, 
             notes = :notes,
             updated_at = NOW()
         WHERE user_id = :userId`,
        {
          replacements: {
            totalLoans: update.total_loans_taken,
            behavior: update.last_payment_behavior,
            notes: update.notes,
            userId: update.user_id,
          },
        },
      );
    }
  },

  async down(queryInterface) {
    // Remove migrated data in reverse order
    await queryInterface.bulkDelete('loan_history', {}, {});
    await queryInterface.bulkDelete('loan_repayment', {}, {});
    await queryInterface.bulkDelete('kitty_loan', {}, {});
    
    // Reset member loan status
    await queryInterface.sequelize.query(
      `UPDATE member_loan_status 
       SET total_loans_taken = 0, 
           last_payment_behavior = 'GOOD', 
           notes = 'Initial setup - eligible for loans',
           updated_at = NOW()`,
    );
  },
};