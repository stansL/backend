module.exports = {
  async up(queryInterface) {
    // Get actual user IDs from the database
    const users = await queryInterface.sequelize.query(
      'SELECT id, email FROM user ORDER BY id',
      { type: queryInterface.sequelize.QueryTypes.SELECT },
    );
    
    // Map users by email to get their actual IDs
    const adminId = users.find(u => u.email === 'admin@decasoft.com')?.id;
    const johnId = users.find(u => u.email === 'john@decasoft.com')?.id;
    const janeId = users.find(u => u.email === 'jane@decasoft.com')?.id;
    
    if (!adminId || !johnId || !janeId) {
      throw new Error('Required users not found in database');
    }

    // Insert Support Tickets
    await queryInterface.bulkInsert('support_ticket', [
      {
        ticket_number: 'TKT-001',
        title: 'Login Issues',
        description: 'User unable to login with correct credentials',
        status: 'open',
        priority: 'high',
        category: 'Authentication',
        user_id: johnId, // John Doe
        assigned_to: adminId, // Admin
        tags: JSON.stringify(['login', 'authentication', 'urgent']),
        created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
        updated_at: new Date(),
      },
      {
        ticket_number: 'TKT-002',
        title: 'Dashboard Loading Slowly',
        description: 'Dashboard takes too long to load chart data',
        status: 'in_progress',
        priority: 'medium',
        category: 'Performance',
        user_id: janeId, // Jane Smith
        assigned_to: adminId, // Admin
        tags: JSON.stringify(['performance', 'dashboard', 'charts']),
        created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
        updated_at: new Date(),
      },
      {
        ticket_number: 'TKT-003',
        title: 'Feature Request: Dark Mode',
        description: 'Please add dark mode support to the application',
        status: 'open',
        priority: 'low',
        category: 'Feature Request',
        user_id: johnId, // John Doe
        tags: JSON.stringify(['feature', 'ui', 'theme']),
        created_at: new Date(Date.now() - 3 * 60 * 60 * 1000), // 3 hours ago
        updated_at: new Date(),
      },
    ], {});

    // Insert Todo Tasks
    await queryInterface.bulkInsert('todo_task', [
      {
        title: 'Review Q3 Financial Reports',
        description: 'Analyze financial performance and prepare summary',
        completed: false,
        priority: 'high',
        due_date: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // 2 days from now
        user_id: adminId, // Admin
        category: 'Finance',
        tags: JSON.stringify(['finance', 'reports', 'quarterly']),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        title: 'Update User Documentation',
        description: 'Update user manual with new features',
        completed: true,
        priority: 'medium',
        user_id: janeId, // Jane Smith
        category: 'Documentation',
        tags: JSON.stringify(['docs', 'user-guide']),
        completed_at: new Date(Date.now() - 1 * 60 * 60 * 1000), // 1 hour ago
        created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
        updated_at: new Date(),
      },
      {
        title: 'Prepare Team Meeting Agenda',
        description: 'Create agenda for next team meeting',
        completed: false,
        priority: 'medium',
        due_date: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000), // tomorrow
        user_id: johnId, // John Doe
        category: 'Meeting',
        tags: JSON.stringify(['meeting', 'team', 'agenda']),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        title: 'Code Review: Authentication Module',
        description: 'Review new authentication implementation',
        completed: true,
        priority: 'high',
        user_id: adminId, // Admin
        category: 'Development',
        tags: JSON.stringify(['code-review', 'authentication']),
        completed_at: new Date(Date.now() - 30 * 60 * 1000), // 30 minutes ago
        created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
        updated_at: new Date(),
      },
    ], {});

    // Insert Timeline Events
    await queryInterface.bulkInsert('timeline_event', [
      {
        title: 'System Maintenance Completed',
        description: 'Scheduled maintenance window completed successfully',
        type: 'success',
        icon: 'fa-tools',
        color: 'success',
        user_id: adminId, // Admin
        metadata: JSON.stringify({ duration: '2 hours', downtime: '0 minutes' }),
        is_public: true,
        created_at: new Date(Date.now() - 4 * 60 * 60 * 1000), // 4 hours ago
        updated_at: new Date(),
      },
      {
        title: 'New User Registration',
        description: 'Jane Smith joined the platform',
        type: 'info',
        icon: 'fa-user-plus',
        color: 'primary',
        user_id: janeId, // Jane Smith
        metadata: JSON.stringify({ role: 'manager', department: 'Marketing' }),
        is_public: true,
        created_at: new Date(Date.now() - 6 * 60 * 60 * 1000), // 6 hours ago
        updated_at: new Date(),
      },
      {
        title: 'Database Backup Completed',
        description: 'Automated daily backup completed successfully',
        type: 'info',
        icon: 'fa-database',
        color: 'info',
        metadata: JSON.stringify({ size: '2.3 GB', duration: '15 minutes' }),
        is_public: false,
        created_at: new Date(Date.now() - 12 * 60 * 60 * 1000), // 12 hours ago
        updated_at: new Date(),
      },
      {
        title: 'Security Alert: Failed Login Attempts',
        description: 'Multiple failed login attempts detected',
        type: 'warning',
        icon: 'fa-shield-alt',
        color: 'warning',
        metadata: JSON.stringify({ attempts: 5, ip: '192.168.1.100', blocked: true }),
        is_public: false,
        created_at: new Date(Date.now() - 18 * 60 * 60 * 1000), // 18 hours ago
        updated_at: new Date(),
      },
      {
        title: 'Feature Release: Enhanced Dashboard',
        description: 'New dashboard features are now live',
        type: 'update',
        icon: 'fa-rocket',
        color: 'success',
        user_id: adminId, // Admin
        metadata: JSON.stringify({ version: '2.1.0', features: ['real-time updates', 'new charts'] }),
        is_public: true,
        created_at: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
        updated_at: new Date(),
      },
    ], {});
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('timeline_event', null, {});
    await queryInterface.bulkDelete('todo_task', null, {});
    await queryInterface.bulkDelete('support_ticket', null, {});
  },
};
