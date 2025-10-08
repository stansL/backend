const { DataTypes } = require('sequelize');

module.exports = {
  async up(queryInterface) {
    // Add missing columns to notification_settings table
    await queryInterface.addColumn('notification_settings', 'is_active', {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    });
    
    await queryInterface.addColumn('notification_settings', 'created_by', {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1, // Default to user ID 1 for existing records
      references: {
        model: 'user',
        key: 'id',
      },
    });
    
    await queryInterface.addColumn('notification_settings', 'updated_by', {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'user',
        key: 'id',
      },
    });

    // Add indexes
    await queryInterface.addIndex('notification_settings', ['is_active']);
    await queryInterface.addIndex('notification_settings', ['created_by']);
    await queryInterface.addIndex('system_settings', ['is_active']);
    await queryInterface.addIndex('system_settings', ['created_by']);
  },

  async down(queryInterface) {
    // Remove indexes first
    await queryInterface.removeIndex('notification_settings', ['is_active']);
    await queryInterface.removeIndex('notification_settings', ['created_by']);
    await queryInterface.removeIndex('system_settings', ['is_active']);
    await queryInterface.removeIndex('system_settings', ['created_by']);

    // Remove added columns
    await queryInterface.removeColumn('notification_settings', 'updated_by');
    await queryInterface.removeColumn('notification_settings', 'created_by');
    await queryInterface.removeColumn('notification_settings', 'is_active');
  },
};