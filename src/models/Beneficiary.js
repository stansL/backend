import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Beneficiary = sequelize.define('Beneficiary', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'user_id',
    references: {
      model: 'User',
      key: 'id',
    },
  },
  fullName: {
    type: DataTypes.STRING(100),
    allowNull: false,
    field: 'full_name',
    validate: {
      notEmpty: {
        msg: 'Full name cannot be empty',
      },
      len: {
        args: [2, 100],
        msg: 'Full name must be between 2 and 100 characters',
      },
    },
  },
  email: {
    type: DataTypes.STRING(100),
    allowNull: true,
    validate: {
      isEmail: {
        msg: 'Please provide a valid email address',
      },
    },
  },
  dateOfBirth: {
    type: DataTypes.DATEONLY,
    allowNull: true,
    field: 'date_of_birth',
    validate: {
      isDate: {
        msg: 'Please provide a valid date',
      },
      isBefore: {
        args: new Date().toISOString().split('T')[0],
        msg: 'Date of birth cannot be in the future',
      },
    },
  },
  relationship: {
    type: DataTypes.ENUM('spouse', 'child', 'parent', 'sibling', 'other'),
    allowNull: false,
    validate: {
      isIn: {
        args: [['spouse', 'child', 'parent', 'sibling', 'other']],
        msg: 'Relationship must be one of: spouse, child, parent, sibling, other',
      },
    },
  },
  percentage: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false,
    validate: {
      isDecimal: {
        msg: 'Percentage must be a valid decimal number',
      },
      min: {
        args: [0.01],
        msg: 'Percentage must be at least 0.01%',
      },
      max: {
        args: [100.00],
        msg: 'Percentage cannot exceed 100%',
      },
    },
  },
}, {
  tableName: 'beneficiary',
  underscored: true,
  timestamps: true,
  paranoid: true, // Enables soft deletes
  hooks: {
    beforeValidate: (beneficiary) => {
      // Trim whitespace from string fields
      if (beneficiary.fullName) {
        beneficiary.fullName = beneficiary.fullName.trim();
      }
      if (beneficiary.email) {
        beneficiary.email = beneficiary.email.trim().toLowerCase();
      }
    },
  },
});

// Virtual field for age calculation
Beneficiary.prototype.getAge = function() {
  if (!this.dateOfBirth) return null;
  
  const today = new Date();
  const birthDate = new Date(this.dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  return age;
};

// Instance method to include age in JSON output
Beneficiary.prototype.toJSON = function() {
  const values = { ...this.get() };
  values.age = this.getAge();
  return values;
};

export default Beneficiary;