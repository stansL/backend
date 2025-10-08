import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const NotificationSettings = sequelize.define('NotificationSettings', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  emailNotifications: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
    field: 'email_notifications',
  },
  smsNotifications: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
    field: 'sms_notifications',
  },
  reminderDays: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 3,
    validate: {
      min: 1,
      max: 30,
    },
    field: 'reminder_days',
  },
  overdueReminderFrequency: {
    type: DataTypes.ENUM('daily', 'weekly', 'monthly'),
    allowNull: false,
    defaultValue: 'weekly',
    validate: {
      isIn: [['daily', 'weekly', 'monthly']],
    },
    field: 'overdue_reminder_frequency',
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
  tableName: 'notification_settings',
  underscored: true,
  timestamps: true,
  paranoid: true,
  indexes: [
    {
      fields: ['is_active'],
    },
    {
      fields: ['created_by'],
    },
  ],
});

export default NotificationSettings;