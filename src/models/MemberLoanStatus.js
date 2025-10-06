import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const MemberLoanStatus = sequelize.define('MemberLoanStatus', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    unique: true,
    references: {
      model: 'user',
      key: 'id',
    },
    field: 'user_id',
  },
  isEligible: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
    field: 'is_eligible',
  },
  blockedUntil: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'blocked_until',
  },
  blockReason: {
    type: DataTypes.ENUM('DEFAULT', 'MANUAL_ADMIN', 'LATE_PAYMENT', 'OTHER'),
    allowNull: true,
    field: 'block_reason',
  },
  lastPaymentBehavior: {
    type: DataTypes.ENUM('EXCELLENT', 'GOOD', 'AVERAGE', 'POOR', 'DEFAULTED'),
    allowNull: true,
    defaultValue: 'GOOD',
    field: 'last_payment_behavior',
  },
  totalLoansTaken: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    validate: {
      min: 0,
    },
    field: 'total_loans_taken',
  },
  totalDefaults: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    validate: {
      min: 0,
    },
    field: 'total_defaults',
  },
  lastDefaultDate: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'last_default_date',
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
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
  tableName: 'member_loan_status',
  underscored: true,
  timestamps: true,
  paranoid: false,
  indexes: [
    {
      fields: ['user_id'],
      unique: true,
    },
    {
      fields: ['is_eligible'],
    },
    {
      fields: ['blocked_until'],
    },
  ],
});

// Instance methods
MemberLoanStatus.prototype.isCurrentlyBlocked = function() {
  if (!this.blockedUntil) return false;
  return new Date() < new Date(this.blockedUntil);
};

MemberLoanStatus.prototype.getDaysUntilUnblocked = function() {
  if (!this.isCurrentlyBlocked()) return 0;
  const now = new Date();
  const blockedUntil = new Date(this.blockedUntil);
  const diffTime = Math.abs(blockedUntil - now);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

MemberLoanStatus.prototype.calculateEligibility = function() {
  // Basic eligibility logic - can be enhanced
  if (this.isCurrentlyBlocked()) return false;
  if (this.lastPaymentBehavior === 'DEFAULTED') return false;
  return this.isEligible;
};

export default MemberLoanStatus;