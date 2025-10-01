import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';
import User from './User.js';

const TimelineEvent = sequelize.define('TimelineEvent', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  title: {
    type: DataTypes.STRING(200),
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  type: {
    type: DataTypes.ENUM('info', 'success', 'warning', 'error', 'update'),
    defaultValue: 'info',
  },
  icon: {
    type: DataTypes.STRING(50),
    allowNull: true,
  },
  color: {
    type: DataTypes.STRING(20),
    allowNull: true,
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: {
      model: User,
      key: 'id',
    },
  },
  metadata: {
    type: DataTypes.JSON,
    allowNull: true,
  },
  isPublic: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  tableName: 'timeline_event',
  underscored: true,
  timestamps: true,
  paranoid: true,
});

export default TimelineEvent;
