const { DataTypes } = require('sequelize');

module.exports = {
  async up(queryInterface) {
    await queryInterface.createTable('payment_mode', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: DataTypes.INTEGER,
      },
      name: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: true,
      },
      code: {
        type: DataTypes.STRING(20),
        allowNull: false,
        unique: true,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      display_color: {
        type: DataTypes.STRING(7),
        allowNull: true,
      },
      icon_class: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      sort_order: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      is_active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      created_at: {
        allowNull: false,
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
      updated_at: {
        allowNull: false,
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
      deleted_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    });

    // Add indexes (check if they don't exist)
    try {
      await queryInterface.addIndex('payment_mode', ['is_active'], {
        name: 'payment_mode_is_active_idx',
      });
    } catch (error) {
      // Index may already exist
    }
    
    try {
      await queryInterface.addIndex('payment_mode', ['sort_order'], {
        name: 'payment_mode_sort_order_idx',
      });
    } catch (error) {
      // Index may already exist
    }
  },

  async down(queryInterface) {
    await queryInterface.dropTable('payment_mode');
  },
};