import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const KittyLoan = sequelize.define('KittyLoan', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  loanId: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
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
  principalAmount: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    validate: {
      isDecimal: true,
      min: 0.01,
    },
    field: 'principal_amount',
  },
  interestRate: {
    type: DataTypes.DECIMAL(5, 4),
    allowNull: false,
    validate: {
      isDecimal: true,
      min: 0,
      max: 1,
    },
    field: 'interest_rate',
  },
  interestAmount: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    validate: {
      isDecimal: true,
      min: 0,
    },
    field: 'interest_amount',
  },
  totalAmountDue: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    validate: {
      isDecimal: true,
      min: 0,
    },
    field: 'total_amount_due',
  },
  outstandingPrincipal: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    validate: {
      isDecimal: true,
      min: 0,
    },
    field: 'outstanding_principal',
  },
  outstandingInterest: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    validate: {
      isDecimal: true,
      min: 0,
    },
    field: 'outstanding_interest',
  },
  totalPaid: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    defaultValue: 0.00,
    validate: {
      isDecimal: true,
      min: 0,
    },
    field: 'total_paid',
  },
  disbursementDate: {
    type: DataTypes.DATE,
    allowNull: false,
    field: 'disbursement_date',
  },
  dueDate: {
    type: DataTypes.DATE,
    allowNull: false,
    field: 'due_date',
  },
  currentDueDate: {
    type: DataTypes.DATE,
    allowNull: false,
    field: 'current_due_date',
  },
  status: {
    type: DataTypes.ENUM('ACTIVE', 'PARTIALLY_PAID', 'ROLLED_OVER', 'PENDING_DEFAULT', 'COMPLETED', 'DEFAULTED', 'WRITTEN_OFF'),
    allowNull: false,
    defaultValue: 'ACTIVE',
  },
  rolloverCount: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    validate: {
      min: 0,
    },
    field: 'rollover_count',
  },
  isRolloverEligible: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
    field: 'is_rollover_eligible',
  },
  defaultDate: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'default_date',
  },
  completionDate: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'completion_date',
  },
  disbursedBy: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'user',
      key: 'id',
    },
    field: 'disbursed_by',
  },
  approvedBy: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'user',
      key: 'id',
    },
    field: 'approved_by',
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  exemptFromAutoDefault: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
    field: 'exempt_from_auto_default',
    comment: 'If true, loan is excluded from automated defaulting',
  },
  metadata: {
    type: DataTypes.JSON,
    allowNull: true,
  },
}, {
  tableName: 'kitty_loan',
  underscored: true,
  timestamps: true,
  paranoid: true,
  indexes: [
    {
      fields: ['user_id'],
    },
    {
      fields: ['status'],
    },
    {
      fields: ['current_due_date'],
    },
    {
      fields: ['disbursement_date'],
    },
    {
      fields: ['loan_id'],
      unique: true,
    },
  ],
});

// Instance methods
KittyLoan.prototype.isOverdue = function() {
  return new Date() > new Date(this.currentDueDate);
};

KittyLoan.prototype.getDaysOverdue = function() {
  if (!this.isOverdue()) return 0;
  const now = new Date();
  const dueDate = new Date(this.currentDueDate);
  const diffTime = Math.abs(now - dueDate);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

KittyLoan.prototype.canRollover = function() {
  // Can rollover if interest is fully paid and not yet defaulted
  return this.outstandingInterest <= 0 && this.status !== 'DEFAULTED' && !this.isOverdue();
};

KittyLoan.prototype.getTotalOutstanding = function() {
  return parseFloat(this.outstandingPrincipal) + parseFloat(this.outstandingInterest);
};

KittyLoan.prototype.getPaymentProgress = function() {
  const totalDue = parseFloat(this.totalAmountDue);
  const totalPaid = parseFloat(this.totalPaid);
  return totalDue > 0 ? (totalPaid / totalDue) * 100 : 0;
};

// Static methods
KittyLoan.generateLoanId = function() {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substr(2, 6).toUpperCase();
  return `KL${timestamp}${random}`;
};

export default KittyLoan;