const { DataTypes } = require('sequelize');

module.exports = {
  async up(queryInterface) {
    // Create user table with snake_case columns
    await queryInterface.createTable('user', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: DataTypes.INTEGER,
      },
      first_name: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      last_name: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      email: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
      },
      password: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      role: {
        type: DataTypes.ENUM('admin', 'user', 'manager'),
        defaultValue: 'user',
      },
      avatar: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      is_active: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      last_login: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      reset_password_token: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      reset_password_expires: {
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

    // Create dashboard_stat table with snake_case columns
    await queryInterface.createTable('dashboard_stat', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: DataTypes.INTEGER,
      },
      key: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: true,
      },
      label: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      value: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false,
        defaultValue: 0,
      },
      previous_value: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: true,
      },
      change: {
        type: DataTypes.DECIMAL(5, 2),
        allowNull: true,
      },
      change_type: {
        type: DataTypes.ENUM('increase', 'decrease', 'neutral'),
        defaultValue: 'neutral',
      },
      icon: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      color: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      category: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      is_active: {
        type: DataTypes.BOOLEAN,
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

    // Create support_ticket table with snake_case columns
    await queryInterface.createTable('support_ticket', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: DataTypes.INTEGER,
      },
      ticket_number: {
        type: DataTypes.STRING(20),
        allowNull: false,
        unique: true,
      },
      title: {
        type: DataTypes.STRING(200),
        allowNull: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      status: {
        type: DataTypes.ENUM('open', 'in_progress', 'resolved', 'closed'),
        defaultValue: 'open',
      },
      priority: {
        type: DataTypes.ENUM('low', 'medium', 'high', 'urgent'),
        defaultValue: 'medium',
      },
      category: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      user_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'user',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      assigned_to: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
          model: 'user',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      resolved_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      tags: {
        type: DataTypes.JSON,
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

    // Create todo_task table with snake_case columns
    await queryInterface.createTable('todo_task', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: DataTypes.INTEGER,
      },
      title: {
        type: DataTypes.STRING(200),
        allowNull: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      completed: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      priority: {
        type: DataTypes.ENUM('low', 'medium', 'high'),
        defaultValue: 'medium',
      },
      due_date: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      user_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'user',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      category: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      tags: {
        type: DataTypes.JSON,
        allowNull: true,
      },
      completed_at: {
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

    // Create timeline_event table with snake_case columns
    await queryInterface.createTable('timeline_event', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: DataTypes.INTEGER,
      },
      title: {
        type: DataTypes.STRING(200),
        allowNull: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      type: {
        type: DataTypes.ENUM('info', 'success', 'warning', 'error', 'update'),
        defaultValue: 'info',
      },
      icon: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      color: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
      user_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
        references: {
          model: 'user',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      metadata: {
        type: DataTypes.JSON,
        allowNull: true,
      },
      is_public: {
        type: DataTypes.BOOLEAN,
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

    // Create chart_data_point table with snake_case columns
    await queryInterface.createTable('chart_data_point', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: DataTypes.INTEGER,
      },
      chart_type: {
        type: DataTypes.ENUM('line', 'bar', 'pie', 'doughnut', 'area'),
        allowNull: false,
      },
      chart_key: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      label: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      data: {
        type: DataTypes.JSON,
        allowNull: false,
      },
      options: {
        type: DataTypes.JSON,
        allowNull: true,
      },
      category: {
        type: DataTypes.STRING(50),
        allowNull: true,
      },
      date_range: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
      is_active: {
        type: DataTypes.BOOLEAN,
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

    // Add indexes for user table
    await queryInterface.addIndex('user', ['email']);
    await queryInterface.addIndex('user', ['role']);
    await queryInterface.addIndex('user', ['is_active']);

    // Add indexes for dashboard_stat table
    await queryInterface.addIndex('dashboard_stat', ['key']);
    await queryInterface.addIndex('dashboard_stat', ['category']);
    await queryInterface.addIndex('dashboard_stat', ['is_active']);

    // Add indexes for support_ticket table
    await queryInterface.addIndex('support_ticket', ['ticket_number']);
    await queryInterface.addIndex('support_ticket', ['user_id']);
    await queryInterface.addIndex('support_ticket', ['assigned_to']);
    await queryInterface.addIndex('support_ticket', ['status']);
    await queryInterface.addIndex('support_ticket', ['priority']);
    await queryInterface.addIndex('support_ticket', ['category']);

    // Add indexes for todo_task table
    await queryInterface.addIndex('todo_task', ['user_id']);
    await queryInterface.addIndex('todo_task', ['completed']);
    await queryInterface.addIndex('todo_task', ['priority']);
    await queryInterface.addIndex('todo_task', ['category']);
    await queryInterface.addIndex('todo_task', ['due_date']);

    // Add indexes for timeline_event table
    await queryInterface.addIndex('timeline_event', ['user_id']);
    await queryInterface.addIndex('timeline_event', ['type']);
    await queryInterface.addIndex('timeline_event', ['is_public']);
    await queryInterface.addIndex('timeline_event', ['created_at']);

    // Add indexes for chart_data_point table
    await queryInterface.addIndex('chart_data_point', ['chart_type']);
    await queryInterface.addIndex('chart_data_point', ['chart_key']);
    await queryInterface.addIndex('chart_data_point', ['category']);
    await queryInterface.addIndex('chart_data_point', ['is_active']);

    // Add unique constraint for chart_data_point (chart_type + chart_key combination)
    await queryInterface.addConstraint('chart_data_point', {
      fields: ['chart_type', 'chart_key'],
      type: 'unique',
      name: 'chart_type_key_unique',
    });
  },

  async down(queryInterface) {
    // Drop all tables in reverse dependency order
    await queryInterface.dropTable('chart_data_point');
    await queryInterface.dropTable('timeline_event');
    await queryInterface.dropTable('todo_task');
    await queryInterface.dropTable('support_ticket');
    await queryInterface.dropTable('dashboard_stat');
    await queryInterface.dropTable('user');
  },
};