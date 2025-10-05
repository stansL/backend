const { DataTypes } = require('sequelize');

module.exports = {
  async up(queryInterface) {
    // Drop table if it exists to ensure clean creation
    await queryInterface.dropTable('member_transaction').catch(() => {
      // Table may not exist, ignore error
    });
    
    await queryInterface.createTable('member_transaction', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: DataTypes.INTEGER,
      },
      transaction_id: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: true,
      },
      user_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'user',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      transaction_type_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'transaction_type',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      payment_mode_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'payment_mode',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      amount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        validate: {
          min: 0.01,
        },
      },
      reference_number: {
        type: DataTypes.STRING(100),
        allowNull: true,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      transaction_date: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      status: {
        type: DataTypes.ENUM('PENDING', 'COMPLETED', 'FAILED', 'CANCELLED'),
        allowNull: false,
        defaultValue: 'COMPLETED',
      },
      balance_before: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
      },
      balance_after: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
      },
      processed_by: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
          model: 'user',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      processed_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      metadata: {
        type: DataTypes.JSON,
        allowNull: true,
      },
      migrated_from: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      migrated_at: {
        type: DataTypes.DATE,
        allowNull: true,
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

    // Add indexes for performance (check if they don't exist)
    const indexesToCreate = [
      { name: 'member_transaction_user_id_idx', fields: ['user_id'] },
      { name: 'member_transaction_type_id_idx', fields: ['transaction_type_id'] },
      { name: 'member_transaction_payment_mode_id_idx', fields: ['payment_mode_id'] },
      { name: 'member_transaction_date_idx', fields: ['transaction_date'] },
      { name: 'member_transaction_status_idx', fields: ['status'] },
      { name: 'member_transaction_transaction_id_idx', fields: ['transaction_id'] },
    ];

    for (const index of indexesToCreate) {
      try {
        await queryInterface.addIndex('member_transaction', index.fields, {
          name: index.name,
        });
      } catch (error) {
        // Index may already exist
      }
    }
  },

  async down(queryInterface) {
    await queryInterface.dropTable('member_transaction');
  },
};