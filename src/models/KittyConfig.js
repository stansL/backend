import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const KittyConfig = sequelize.define('KittyConfig', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  totalCap: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    validate: {
      isDecimal: true,
      min: 0,
    },
    field: 'total_cap',
  },
  currentInterestRate: {
    type: DataTypes.DECIMAL(5, 4),
    allowNull: false,
    defaultValue: 0.025,
    validate: {
      isDecimal: true,
      min: 0,
      max: 1,
    },
    field: 'current_interest_rate',
  },
  defaultLoanDurationDays: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 30,
    validate: {
      min: 1,
      max: 365,
    },
    field: 'default_loan_duration_days',
  },
  maxLoanAmount: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true,
    validate: {
      isDecimal: true,
      min: 0,
    },
    field: 'max_loan_amount',
  },
  gracePeriodDays: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 3,
    validate: {
      min: 0,
      max: 30,
    },
    field: 'grace_period_days',
  },
  defaultBlockDurationMonths: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 6,
    validate: {
      min: 1,
      max: 60,
    },
    field: 'default_block_duration_months',
  },
  // === MISSING LOAN SETTINGS ===
  minLoanAmount: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    defaultValue: 1000,
    validate: {
      isDecimal: true,
      min: 0,
    },
    field: 'min_loan_amount',
  },
  allowEarlyRepayment: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
    field: 'allow_early_repayment',
  },
  allowPartialPayments: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
    field: 'allow_partial_payments',
  },
  // === MISSING BUSINESS RULES ===
  maxActiveLoans: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 3,
    validate: {
      min: 1,
      max: 10,
    },
    field: 'max_active_loans',
  },
  lateFeePercentage: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false,
    defaultValue: 1.0,
    validate: {
      isDecimal: true,
      min: 0,
      max: 10,
    },
    field: 'late_fee_percentage',
  },
  requireGuarantor: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
    field: 'require_guarantor',
  },
  autoRollover: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
    field: 'auto_rollover',
  },
  autoDefault: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
    field: 'auto_default',
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
    field: 'is_active',
  },
  createdBy: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'user',
      key: 'id',
    },
    field: 'created_by',
  },
  updatedBy: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'user',
      key: 'id',
    },
    field: 'updated_by',
  },
}, {
  tableName: 'kitty_config',
  underscored: true,
  timestamps: true,
  paranoid: true,
  indexes: [
    {
      fields: ['is_active'],
    },
  ],
});

export default KittyConfig;