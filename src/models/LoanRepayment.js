import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const LoanRepayment = sequelize.define('LoanRepayment', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  repaymentId: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
    field: 'repayment_id',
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
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'user',
      key: 'id',
    },
    field: 'user_id',
  },
  amount: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    validate: {
      isDecimal: true,
      min: 0.01,
    },
  },
  principalPortion: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    defaultValue: 0.00,
    validate: {
      isDecimal: true,
      min: 0,
    },
    field: 'principal_portion',
  },
  interestPortion: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    defaultValue: 0.00,
    validate: {
      isDecimal: true,
      min: 0,
    },
    field: 'interest_portion',
  },
  paymentDate: {
    type: DataTypes.DATE,
    allowNull: false,
    field: 'payment_date',
  },
  paymentMethod: {
    type: DataTypes.ENUM('CASH', 'MOBILE_MONEY', 'BANK_TRANSFER', 'CHEQUE', 'OTHER'),
    allowNull: false,
    defaultValue: 'CASH',
    field: 'payment_method',
  },
  referenceNumber: {
    type: DataTypes.STRING(100),
    allowNull: true,
    field: 'reference_number',
  },
  receiptNumber: {
    type: DataTypes.STRING(100),
    allowNull: true,
    field: 'receipt_number',
  },
  status: {
    type: DataTypes.ENUM('PENDING', 'CONFIRMED', 'REVERSED'),
    allowNull: false,
    defaultValue: 'CONFIRMED',
  },
  processedBy: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'user',
      key: 'id',
    },
    field: 'processed_by',
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
}, {
  tableName: 'loan_repayment',
  underscored: true,
  timestamps: true,
  paranoid: true,
  indexes: [
    {
      fields: ['loan_id'],
    },
    {
      fields: ['user_id'],
    },
    {
      fields: ['payment_date'],
    },
    {
      fields: ['status'],
    },
    {
      fields: ['repayment_id'],
      unique: true,
    },
  ],
});

// Instance methods
LoanRepayment.prototype.isReversible = function() {
  // Can only reverse within 24 hours and if status is CONFIRMED
  if (this.status !== 'CONFIRMED') return false;
  const now = new Date();
  const paymentDate = new Date(this.paymentDate);
  const hoursSincePayment = (now - paymentDate) / (1000 * 60 * 60);
  return hoursSincePayment <= 24;
};

LoanRepayment.prototype.getTotalAmount = function() {
  return parseFloat(this.principalPortion) + parseFloat(this.interestPortion);
};

// Static methods
LoanRepayment.generateRepaymentId = function() {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substr(2, 6).toUpperCase();
  return `REP${timestamp}${random}`;
};

LoanRepayment.calculateAllocation = function(paymentAmount, outstandingInterest, outstandingPrincipal) {
  // Interest-first allocation
  const interestPortion = Math.min(parseFloat(paymentAmount), parseFloat(outstandingInterest));
  let principalPortion = Math.max(0, parseFloat(paymentAmount) - interestPortion);
  
  // Ensure principal portion doesn't exceed outstanding principal
  principalPortion = Math.min(principalPortion, parseFloat(outstandingPrincipal));
  
  return {
    interestPortion: parseFloat(interestPortion.toFixed(2)),
    principalPortion: parseFloat(principalPortion.toFixed(2)),
  };
};

export default LoanRepayment;