'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  up: async (queryInterface, Sequelize) => {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      // Create notification_settings table with correct structure
      await queryInterface.createTable('notification_settings', {
        id: {
          type: Sequelize.INTEGER,
          primaryKey: true,
          autoIncrement: true,
          allowNull: false,
        },
        email_notifications: {
          type: Sequelize.BOOLEAN,
          allowNull: false,
          defaultValue: true,
        },
        sms_notifications: {
          type: Sequelize.BOOLEAN,
          allowNull: false,
          defaultValue: false,
        },
        reminder_days: {
          type: Sequelize.INTEGER,
          allowNull: false,
          defaultValue: 3,
        },
        overdue_reminder_frequency: {
          type: Sequelize.ENUM('daily', 'weekly', 'monthly'),
          allowNull: false,
          defaultValue: 'weekly',
        },
        is_active: {
          type: Sequelize.BOOLEAN,
          allowNull: false,
          defaultValue: true,
        },
        created_by: {
          type: Sequelize.INTEGER,
          allowNull: false,
          references: {
            model: 'user',
            key: 'id',
          },
        },
        updated_by: {
          type: Sequelize.INTEGER,
          allowNull: true,
          references: {
            model: 'user',
            key: 'id',
          },
        },
        created_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.NOW,
        },
        updated_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.NOW,
        },
        deleted_at: {
          type: Sequelize.DATE,
          allowNull: true,
        },
      }, { transaction });

      // Create system_settings table with correct structure
      await queryInterface.createTable('system_settings', {
        id: {
          type: Sequelize.INTEGER,
          primaryKey: true,
          autoIncrement: true,
          allowNull: false,
        },
        currency: {
          type: Sequelize.ENUM('KSH', 'USD', 'EUR', 'GBP'),
          allowNull: false,
          defaultValue: 'KSH',
        },
        timezone: {
          type: Sequelize.STRING(50),
          allowNull: false,
          defaultValue: 'Africa/Nairobi',
        },
        date_format: {
          type: Sequelize.ENUM('DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'),
          allowNull: false,
          defaultValue: 'DD/MM/YYYY',
        },
        is_active: {
          type: Sequelize.BOOLEAN,
          allowNull: false,
          defaultValue: true,
        },
        created_by: {
          type: Sequelize.INTEGER,
          allowNull: false,
          references: {
            model: 'user',
            key: 'id',
          },
        },
        updated_by: {
          type: Sequelize.INTEGER,
          allowNull: true,
          references: {
            model: 'user',
            key: 'id',
          },
        },
        created_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.NOW,
        },
        updated_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.NOW,
        },
        deleted_at: {
          type: Sequelize.DATE,
          allowNull: true,
        },
      }, { transaction });

      // Add indexes
      await queryInterface.addIndex('notification_settings', ['is_active'], { transaction });
      await queryInterface.addIndex('notification_settings', ['created_by'], { transaction });
      await queryInterface.addIndex('system_settings', ['is_active'], { transaction });
      await queryInterface.addIndex('system_settings', ['created_by'], { transaction });

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },

  down: async (queryInterface, _Sequelize) => {
    const transaction = await queryInterface.sequelize.transaction();
    
    try {
      await queryInterface.dropTable('system_settings', { transaction });
      await queryInterface.dropTable('notification_settings', { transaction });

      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }
  },
};
