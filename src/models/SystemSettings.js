import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const SystemSettings = sequelize.define('SystemSettings', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  currency: {
    type: DataTypes.ENUM('KSH', 'USD', 'EUR', 'GBP'),
    allowNull: false,
    defaultValue: 'KSH',
    validate: {
      isIn: [['KSH', 'USD', 'EUR', 'GBP']],
    },
  },
  timezone: {
    type: DataTypes.STRING(50),
    allowNull: false,
    defaultValue: 'Africa/Nairobi',
    validate: {
      len: [1, 50],
    },
  },
  dateFormat: {
    type: DataTypes.ENUM('DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'),
    allowNull: false,
    defaultValue: 'DD/MM/YYYY',
    validate: {
      isIn: [['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD']],
    },
    field: 'date_format',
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
  tableName: 'system_settings',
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

export default SystemSettings;