import { DataTypes } from 'sequelize';
import bcrypt from 'bcryptjs';
import sequelize from '../config/database.js';

const User = sequelize.define('User', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  firstName: {
    type: DataTypes.STRING(50),
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [2, 50],
    },
  },
  lastName: {
    type: DataTypes.STRING(50),
    allowNull: false,
    validate: {
      notEmpty: true,
      len: [2, 50],
    },
  },
  email: {
    type: DataTypes.STRING(100),
    allowNull: false,
    unique: true,
    validate: {
      isEmail: true,
    },
  },
  password: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      len: [6, 255],
    },
  },
  role: {
    type: DataTypes.ENUM('admin', 'user', 'manager'),
    defaultValue: 'user',
  },
  avatar: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  lastLogin: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  resetPasswordToken: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  resetPasswordExpires: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  nationalId: {
    type: DataTypes.STRING(20),
    allowNull: true,
    unique: true,
    validate: {
      isNumeric: {
        msg: 'National ID must contain only numbers',
      },
      len: {
        args: [6, 20],
        msg: 'National ID must be between 6 and 20 digits',
      },
    },
  },
  phoneNumber: {
    type: DataTypes.STRING(15),
    allowNull: true,
    validate: {
      is: {
        args: /^\+254\d{9}$/,
        msg: 'Phone number must be in format +254XXXXXXXXX (Kenyan format)',
      },
    },
  },
  department: {
    type: DataTypes.STRING(100),
    allowNull: true,
    validate: {
      len: {
        args: [2, 100],
        msg: 'Department name must be between 2 and 100 characters',
      },
    },
  },
}, {
  tableName: 'user',
  underscored: true, // Use snake_case for database column names 
  timestamps: true,
  paranoid: true,
  hooks: {
    beforeCreate: async function hashPasswordBeforeCreate(user) {
      if (user.password) {
        const salt = await bcrypt.genSalt(12);
        const hashedPassword = await bcrypt.hash(user.password, salt);
        user.setDataValue('password', hashedPassword);
      }
    },
    beforeUpdate: async function hashPasswordBeforeUpdate(user) {
      if (user.changed('password')) {
        const salt = await bcrypt.genSalt(12);
        const hashedPassword = await bcrypt.hash(user.password, salt);
        user.setDataValue('password', hashedPassword);
      }
    },
  },
});

// Define scopes to include/exclude password
User.addScope('withPassword', {
  attributes: { include: ['password'] },
});

// Instance methods
User.prototype.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

User.prototype.toJSON = function toJSON() {
  const values = { ...this.get() };
  delete values.password;
  delete values.resetPasswordToken;
  delete values.resetPasswordExpires;
  return values;
};

export default User;
