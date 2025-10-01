import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const ChartData = sequelize.define('ChartData', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  chartType: {
    type: DataTypes.ENUM('line', 'bar', 'pie', 'doughnut', 'area'),
    allowNull: false,
  },
  chartKey: {
    type: DataTypes.STRING(50),
    allowNull: false,
  },
  label: {
    type: DataTypes.STRING(100),
    allowNull: false,
  },
  data: {
    type: DataTypes.JSON,
    allowNull: false,
  },
  options: {
    type: DataTypes.JSON,
    allowNull: true,
  },
  category: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  dateRange: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'chart_data_point',
  underscored: true,
  timestamps: true,
  paranoid: true,
});

export default ChartData;
