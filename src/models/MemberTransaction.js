import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const MemberTransaction = sequelize.define('MemberTransaction', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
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
  transactionTypeId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'transaction_type',
      key: 'id',
    },
    field: 'transaction_type_id',
  },
  paymentModeId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'payment_mode',
      key: 'id',
    },
    field: 'payment_mode_id',
  },
  amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      isDecimal: true,
      min: 0.01,
    },
  },
  transactionDate: {
    type: DataTypes.DATE,
    allowNull: false,
    validate: {
      isDate: true,
      isBeforeOrToday(value) {
        if (new Date(value) > new Date()) {
          throw new Error('Transaction date cannot be in the future');
        }
      },
    },
    field: 'transaction_date',
  },
  referenceNumber: {
    type: DataTypes.STRING(100),
    allowNull: true,
    field: 'reference_number',
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  status: {
    type: DataTypes.ENUM('PENDING', 'COMPLETED', 'FAILED', 'CANCELLED'),
    allowNull: false,
    defaultValue: 'COMPLETED',
  },
  processedBy: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: 'user',
      key: 'id',
    },
    field: 'processed_by',
  },
  transactionId: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
    field: 'transaction_id',
  },
  balanceBefore: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    field: 'balance_before',
  },
  balanceAfter: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    field: 'balance_after',
  },
  processedAt: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'processed_at',
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  metadata: {
    type: DataTypes.JSON,
    allowNull: true,
  },
  migratedFrom: {
    type: DataTypes.STRING(50),
    allowNull: true,
    field: 'migrated_from',
  },
  migratedAt: {
    type: DataTypes.DATE,
    allowNull: true,
    field: 'migrated_at',
  },
}, {
  tableName: 'member_transaction',
  underscored: true,
  timestamps: true,
  paranoid: true,
  indexes: [
    {
      fields: ['user_id', 'transaction_date'],
    },
    {
      fields: ['transaction_type_id'],
    },
    {
      fields: ['payment_mode_id'],
    },
    {
      fields: ['status'],
    },
    {
      fields: ['reference_number'],
    },
    {
      fields: ['transaction_date'],
    },
  ],
});

export default MemberTransaction;