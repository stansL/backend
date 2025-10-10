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
  exemptFromAutoDefault: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
    field: 'exempt_from_auto_default',
    comment: 'If true, member is excluded from automated defaulting',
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
  // Enhanced eligibility logic
  if (this.isCurrentlyBlocked()) return false;
  if (this.lastPaymentBehavior === 'DEFAULTED') return false;
  
  // Additional checks for poor payment behavior
  if (this.lastPaymentBehavior === 'POOR' && this.totalLoansTaken > 2) {
    return false; // Poor behavior with multiple loans = ineligible
  }
  
  return this.isEligible;
};

MemberLoanStatus.prototype.calculateEligibilityScore = function(loanData = {}) {
  let score = 100; // Start with perfect score
  const reasons = [];
  
  // Factor 1: Block status
  if (this.isCurrentlyBlocked()) {
    score = 0;
    reasons.push('Currently blocked');
    return { score, reasons, level: 'INELIGIBLE' };
  }
  
  // Factor 2: Payment behavior
  switch (this.lastPaymentBehavior) {
  case 'DEFAULTED':
    score = 0;
    reasons.push('Has defaulted loans');
    return { score, reasons, level: 'INELIGIBLE' };
  case 'POOR':
    score -= 30;
    reasons.push('Poor payment history');
    break;
  case 'AVERAGE':
    score -= 15;
    reasons.push('Average payment history');
    break;
  case 'GOOD':
    score -= 5;
    break;
  case 'EXCELLENT':
    // No deduction
    break;
  }
  
  // Factor 3: Active loans (from passed data)
  const activeLoans = loanData.activeLoansCount || 0;
  if (activeLoans > 2) {
    score -= 25;
    reasons.push('Too many active loans');
  } else if (activeLoans > 1) {
    score -= 10;
    reasons.push('Multiple active loans');
  }
  
  // Factor 4: Overdue loans
  const overdueLoans = loanData.overdueLoansCount || 0;
  if (overdueLoans > 0) {
    score -= 40;
    reasons.push(`${overdueLoans} overdue loan(s)`);
  }
  
  // Factor 5: Loan history
  if (this.totalLoansTaken === 0) {
    score -= 10; // New borrower penalty
    reasons.push('New borrower');
  } else if (this.totalLoansTaken > 5) {
    score += 5; // Experience bonus
  }
  
  // Determine level
  let level;
  if (score >= 90) level = 'EXCELLENT';
  else if (score >= 75) level = 'GOOD';
  else if (score >= 60) level = 'AVERAGE';
  else if (score >= 40) level = 'POOR';
  else level = 'INELIGIBLE';
  
  return {
    score: Math.max(0, Math.min(100, score)),
    reasons,
    level,
    isEligible: score >= 60 && level !== 'INELIGIBLE',
  };
};

export default MemberLoanStatus;