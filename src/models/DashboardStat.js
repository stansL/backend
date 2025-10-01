import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const DashboardStat = sequelize.define('DashboardStat', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  key: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true,
  },
  label: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  value: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    defaultValue: 0,
  },
  previousValue: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: true,
  },
  change: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: true,
  },
  changeType: {
    type: DataTypes.ENUM('increase', 'decrease', 'neutral'),
    defaultValue: 'neutral',
  },
  icon: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  color: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  category: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'dashboard_stat',
  underscored: true,
  timestamps: true,
  paranoid: true,
});

export default DashboardStat;
