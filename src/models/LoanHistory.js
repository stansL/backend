import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const LoanHistory = sequelize.define('LoanHistory', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  loanId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'kitty_loan',
      key: 'id',
    },
    field: 'loan_id',
  },
  action: {
    type: DataTypes.ENUM('CREATED', 'DISBURSED', 'PAYMENT_RECEIVED', 'ROLLED_OVER', 'DEFAULTED', 'COMPLETED', 'WRITTEN_OFF'),
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  amountInvolved: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
    validate: {
      isDecimal: true,
      min: 0,
    },
    field: 'amount_involved',
  },
  performedBy: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'user',
      key: 'id',
    },
    field: 'performed_by',
  },
  metadata: {
    type: DataTypes.JSON,
    allowNull: true,
  },
}, {
  tableName: 'loan_history',
  underscored: true,
  timestamps: true,
  updatedAt: false, // Only track creation time
  paranoid: false, // No soft deletes for audit logs
  indexes: [
    {
      fields: ['loan_id'],
    },
    {
      fields: ['action'],
    },
    {
      fields: ['created_at'],
    },
    {
      fields: ['performed_by'],
    },
  ],
});

// Static methods for creating history entries
LoanHistory.logAction = async function(loanId, action, description, performedBy, amountInvolved = null, metadata = null, transaction = null) {
  return await this.create({
    loanId,
    action,
    description,
    performedBy,
    amountInvolved,
    metadata,
  }, { transaction });
};

LoanHistory.logLoanCreation = async function(loanId, amount, performedBy, metadata = null, transaction = null) {
  return await this.logAction(
    loanId,
    'CREATED',
    `Loan created for amount ${amount}`,
    performedBy,
    amount,
    metadata,
    transaction,
  );
};

LoanHistory.logDisbursement = async function(loanId, amount, performedBy, metadata = null, transaction = null) {
  return await this.logAction(
    loanId,
    'DISBURSED',
    `Loan amount ${amount} disbursed to member`,
    performedBy,
    amount,
    metadata,
    transaction,
  );
};

LoanHistory.logPayment = async function(loanId, amount, performedBy, metadata = null, transaction = null) {
  return await this.logAction(
    loanId,
    'PAYMENT_RECEIVED',
    `Payment of ${amount} received`,
    performedBy,
    amount,
    metadata,
    transaction,
  );
};

LoanHistory.logRollover = async function(loanId, remainingPrincipal, performedBy, metadata = null, transaction = null) {
  return await this.logAction(
    loanId,
    'ROLLED_OVER',
    `Loan rolled over with remaining principal ${remainingPrincipal}`,
    performedBy,
    remainingPrincipal,
    metadata,
    transaction,
  );
};

LoanHistory.logDefault = async function(loanId, outstandingAmount, performedBy, metadata = null, transaction = null) {
  return await this.logAction(
    loanId,
    'DEFAULTED',
    `Loan defaulted with outstanding amount ${outstandingAmount}`,
    performedBy,
    outstandingAmount,
    metadata,
    transaction,
  );
};

LoanHistory.logCompletion = async function(loanId, performedBy, metadata = null, transaction = null) {
  return await this.logAction(
    loanId,
    'COMPLETED',
    'Loan fully repaid and completed',
    performedBy,
    null,
    metadata,
    transaction,
  );
};

export default LoanHistory;