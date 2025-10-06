const { DataTypes } = require('sequelize');

module.exports = {
  async up(queryInterface) {
    // 1. Create Kitty Configuration Table
    await queryInterface.createTable('kitty_config', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: DataTypes.INTEGER,
      },
      total_cap: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        comment: 'Maximum amount available in the kitty',
      },
      current_interest_rate: {
        type: DataTypes.DECIMAL(5, 4),
        allowNull: false,
        defaultValue: 0.025,
        comment: 'Current interest rate as decimal (e.g., 0.025 for 2.5%)',
      },
      default_loan_duration_days: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 30,
        comment: 'Default loan duration in days',
      },
      max_loan_amount: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: true,
        comment: 'Maximum loan amount per member',
      },
      grace_period_days: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 3,
        comment: 'Grace period before default',
      },
      default_block_duration_months: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 6,
        comment: 'How long to block defaulters (months)',
      },
      is_active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      created_by: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'user',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      updated_by: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
          model: 'user',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      created_at: {
        allowNull: false,
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
      updated_at: {
        allowNull: false,
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
      deleted_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    });

    // 2. Create Member Eligibility Status Table
    await queryInterface.createTable('member_loan_status', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: DataTypes.INTEGER,
      },
      user_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        unique: true,
        references: {
          model: 'user',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      is_eligible: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        comment: 'Current eligibility status',
      },
      blocked_until: {
        type: DataTypes.DATE,
        allowNull: true,
        comment: 'Date until which member is blocked (null if not blocked)',
      },
      block_reason: {
        type: DataTypes.ENUM('DEFAULT', 'MANUAL_ADMIN', 'LATE_PAYMENT', 'OTHER'),
        allowNull: true,
        comment: 'Reason for blocking',
      },
      last_payment_behavior: {
        type: DataTypes.ENUM('EXCELLENT', 'GOOD', 'AVERAGE', 'POOR', 'DEFAULTED'),
        allowNull: true,
        defaultValue: 'GOOD',
        comment: 'Assessment of payment behavior',
      },
      total_loans_taken: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      total_defaults: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      last_default_date: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      updated_by: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
          model: 'user',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      created_at: {
        allowNull: false,
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
      updated_at: {
        allowNull: false,
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
    });

    // 3. Create Loans Table
    await queryInterface.createTable('kitty_loan', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: DataTypes.INTEGER,
      },
      loan_id: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: true,
        comment: 'Unique loan identifier',
      },
      user_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'user',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      principal_amount: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        comment: 'Original loan amount',
      },
      interest_rate: {
        type: DataTypes.DECIMAL(5, 4),
        allowNull: false,
        comment: 'Interest rate applied to this loan',
      },
      interest_amount: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        comment: 'Total interest amount calculated',
      },
      total_amount_due: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        comment: 'Principal + Interest',
      },
      outstanding_principal: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        comment: 'Remaining principal amount',
      },
      outstanding_interest: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        comment: 'Remaining interest amount',
      },
      total_paid: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        defaultValue: 0.00,
        comment: 'Total amount paid so far',
      },
      disbursement_date: {
        type: DataTypes.DATE,
        allowNull: false,
        comment: 'Date loan was disbursed',
      },
      due_date: {
        type: DataTypes.DATE,
        allowNull: false,
        comment: 'Original due date (typically 30 days from disbursement)',
      },
      current_due_date: {
        type: DataTypes.DATE,
        allowNull: false,
        comment: 'Current due date (may change with rollovers)',
      },
      status: {
        type: DataTypes.ENUM('ACTIVE', 'PARTIALLY_PAID', 'ROLLED_OVER', 'COMPLETED', 'DEFAULTED', 'WRITTEN_OFF'),
        allowNull: false,
        defaultValue: 'ACTIVE',
      },
      rollover_count: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        comment: 'Number of times loan has been rolled over',
      },
      is_rollover_eligible: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Whether loan can be rolled over (interest paid)',
      },
      default_date: {
        type: DataTypes.DATE,
        allowNull: true,
        comment: 'Date loan was marked as defaulted',
      },
      completion_date: {
        type: DataTypes.DATE,
        allowNull: true,
        comment: 'Date loan was fully paid',
      },
      disbursed_by: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'user',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      approved_by: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
          model: 'user',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      metadata: {
        type: DataTypes.JSON,
        allowNull: true,
        comment: 'Additional loan metadata',
      },
      created_at: {
        allowNull: false,
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
      updated_at: {
        allowNull: false,
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
      deleted_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    });

    // 4. Create Loan Repayments Table
    await queryInterface.createTable('loan_repayment', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: DataTypes.INTEGER,
      },
      repayment_id: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: true,
        comment: 'Unique repayment identifier',
      },
      loan_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'kitty_loan',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      user_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'user',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      amount: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        comment: 'Total repayment amount',
      },
      principal_portion: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        defaultValue: 0.00,
        comment: 'Amount allocated to principal',
      },
      interest_portion: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        defaultValue: 0.00,
        comment: 'Amount allocated to interest',
      },
      payment_date: {
        type: DataTypes.DATE,
        allowNull: false,
        comment: 'Date payment was made',
      },
      payment_method: {
        type: DataTypes.ENUM('CASH', 'MOBILE_MONEY', 'BANK_TRANSFER', 'CHEQUE', 'OTHER'),
        allowNull: false,
        defaultValue: 'CASH',
      },
      reference_number: {
        type: DataTypes.STRING(100),
        allowNull: true,
        comment: 'Payment reference (e.g., M-Pesa code)',
      },
      receipt_number: {
        type: DataTypes.STRING(100),
        allowNull: true,
        comment: 'Internal receipt number',
      },
      status: {
        type: DataTypes.ENUM('PENDING', 'CONFIRMED', 'REVERSED'),
        allowNull: false,
        defaultValue: 'CONFIRMED',
      },
      processed_by: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'user',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      created_at: {
        allowNull: false,
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
      updated_at: {
        allowNull: false,
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
      deleted_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    });

    // 5. Create Loan History/Audit Table
    await queryInterface.createTable('loan_history', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: DataTypes.INTEGER,
      },
      loan_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'kitty_loan',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      action: {
        type: DataTypes.ENUM('CREATED', 'DISBURSED', 'PAYMENT_RECEIVED', 'ROLLED_OVER', 'DEFAULTED', 'COMPLETED', 'WRITTEN_OFF'),
        allowNull: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      amount_involved: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: true,
        comment: 'Amount involved in this action (if applicable)',
      },
      performed_by: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'user',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      metadata: {
        type: DataTypes.JSON,
        allowNull: true,
        comment: 'Additional action metadata',
      },
      created_at: {
        allowNull: false,
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
    });

    // Add indexes for performance
    const indexesToCreate = [
      // Kitty Config indexes
      { table: 'kitty_config', name: 'kitty_config_active_idx', fields: ['is_active'] },
      
      // Member Loan Status indexes
      { table: 'member_loan_status', name: 'member_loan_status_user_id_idx', fields: ['user_id'] },
      { table: 'member_loan_status', name: 'member_loan_status_eligible_idx', fields: ['is_eligible'] },
      { table: 'member_loan_status', name: 'member_loan_status_blocked_until_idx', fields: ['blocked_until'] },
      
      // Kitty Loan indexes
      { table: 'kitty_loan', name: 'kitty_loan_user_id_idx', fields: ['user_id'] },
      { table: 'kitty_loan', name: 'kitty_loan_status_idx', fields: ['status'] },
      { table: 'kitty_loan', name: 'kitty_loan_due_date_idx', fields: ['current_due_date'] },
      { table: 'kitty_loan', name: 'kitty_loan_disbursement_date_idx', fields: ['disbursement_date'] },
      { table: 'kitty_loan', name: 'kitty_loan_id_idx', fields: ['loan_id'] },
      
      // Loan Repayment indexes
      { table: 'loan_repayment', name: 'loan_repayment_loan_id_idx', fields: ['loan_id'] },
      { table: 'loan_repayment', name: 'loan_repayment_user_id_idx', fields: ['user_id'] },
      { table: 'loan_repayment', name: 'loan_repayment_payment_date_idx', fields: ['payment_date'] },
      { table: 'loan_repayment', name: 'loan_repayment_status_idx', fields: ['status'] },
      
      // Loan History indexes
      { table: 'loan_history', name: 'loan_history_loan_id_idx', fields: ['loan_id'] },
      { table: 'loan_history', name: 'loan_history_action_idx', fields: ['action'] },
      { table: 'loan_history', name: 'loan_history_created_at_idx', fields: ['created_at'] },
    ];

    for (const index of indexesToCreate) {
      try {
        await queryInterface.addIndex(index.table, index.fields, {
          name: index.name,
        });
      } catch (error) {
        console.log(`Index ${index.name} may already exist:`, error.message);
      }
    }
  },

  async down(queryInterface) {
    // Drop tables in reverse order due to foreign key constraints
    await queryInterface.dropTable('loan_history');
    await queryInterface.dropTable('loan_repayment');
    await queryInterface.dropTable('kitty_loan');
    await queryInterface.dropTable('member_loan_status');
    await queryInterface.dropTable('kitty_config');
  },
};