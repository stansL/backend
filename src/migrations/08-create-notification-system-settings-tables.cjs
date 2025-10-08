const { DataTypes } = require('sequelize');

module.exports = {
  async up(queryInterface) {
    // Create notification_settings table with correct structure
    await queryInterface.createTable('notification_settings', {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      email_notifications: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      sms_notifications: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      reminder_days: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 3,
      },
      overdue_reminder_frequency: {
        type: DataTypes.ENUM('daily', 'weekly', 'monthly'),
        allowNull: false,
        defaultValue: 'weekly',
      },
      is_active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      created_by: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'user',
          key: 'id',
        },
      },
      updated_by: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
          model: 'user',
          key: 'id',
        },
      },
      created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      updated_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      deleted_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    });

    // Create system_settings table with correct structure
    await queryInterface.createTable('system_settings', {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      currency: {
        type: DataTypes.ENUM('KSH', 'USD', 'EUR', 'GBP'),
        allowNull: false,
        defaultValue: 'KSH',
      },
      timezone: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: 'Africa/Nairobi',
      },
      date_format: {
        type: DataTypes.ENUM('DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'),
        allowNull: false,
        defaultValue: 'DD/MM/YYYY',
      },
      is_active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      created_by: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'user',
          key: 'id',
        },
      },
      updated_by: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
          model: 'user',
          key: 'id',
        },
      },
      created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      updated_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      deleted_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    });

    // Add indexes after table creation
    try {
      await queryInterface.addIndex('notification_settings', ['is_active']);
      await queryInterface.addIndex('notification_settings', ['created_by']);
      await queryInterface.addIndex('system_settings', ['is_active']);
      await queryInterface.addIndex('system_settings', ['created_by']);
    } catch (error) {
      console.log('Index creation error (may already exist):', error.message);
    }
  },

  async down(queryInterface) {
    await queryInterface.dropTable('system_settings');
    await queryInterface.dropTable('notification_settings');
  },
};