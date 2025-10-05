import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const TransactionType = sequelize.define('TransactionType', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  name: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
    validate: {
      notEmpty: true,
      len: [2, 50],
    },
  },
  code: {
    type: DataTypes.STRING(20),
    allowNull: false,
    unique: true,
    validate: {
      notEmpty: true,
      len: [2, 20],
      isUppercase: true,
    },
  },
  category: {
    type: DataTypes.ENUM('INCOME', 'EXPENSE', 'TRANSFER'),
    allowNull: false,
    defaultValue: 'INCOME',
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  displayColor: {
    type: DataTypes.STRING(7),
    allowNull: true,
    validate: {
      is: /^#[0-9A-F]{6}$/i,
    },
    field: 'display_color',
  },
  iconClass: {
    type: DataTypes.STRING(50),
    allowNull: true,
    field: 'icon_class',
  },
  sortOrder: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    field: 'sort_order',
  },
  affectsBalance: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'affects_balance',
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'is_active',
  },
}, {
  tableName: 'transaction_type',
  underscored: true,
  timestamps: true,
  paranoid: true,
  indexes: [
    {
      fields: ['is_active'],
    },
    {
      fields: ['category'],
    },
    {
      fields: ['sort_order'],
    },
  ],
});

export default TransactionType;