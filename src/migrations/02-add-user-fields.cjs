const { DataTypes } = require('sequelize');

module.exports = {
  async up(queryInterface) {
    // Add new columns to the user table
    await queryInterface.addColumn('user', 'national_id', {
      type: DataTypes.STRING(20),
      allowNull: true,
      unique: true,
      comment: 'National ID number - optional for existing users',
    });

    await queryInterface.addColumn('user', 'phone_number', {
      type: DataTypes.STRING(15),
      allowNull: true,
      validate: {
        is: /^\+254\d{9}$/, // Kenyan phone number format
      },
      comment: 'Phone number in format +254XXXXXXXXX - optional for existing users',
    });

    await queryInterface.addColumn('user', 'department', {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: 'User department - optional for existing users',
    });
  },

  async down(queryInterface) {
    // Remove the added columns
    await queryInterface.removeColumn('user', 'national_id');
    await queryInterface.removeColumn('user', 'phone_number');
    await queryInterface.removeColumn('user', 'department');
  },
};