'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // Get the first user ID to use as creator
    const [users] = await queryInterface.sequelize.query(
      'SELECT id FROM user LIMIT 1;'
    );
    const userId = users.length > 0 ? users[0].id : 1;

    // Insert notification settings data based on user's configuration screenshots
    await queryInterface.bulkInsert('notification_settings', [
      {
        id: 1,
        email_notifications: true,
        sms_notifications: false,
        reminder_days: 3,
        overdue_reminder_frequency: 'weekly',
        is_active: true,
        created_by: userId,
        updated_by: null,
        created_at: new Date(),
        updated_at: new Date(),
        deleted_at: null,
      },
    ]);

    // Insert system settings data based on user's configuration screenshots
    await queryInterface.bulkInsert('system_settings', [
      {
        id: 1,
        currency: 'KSH',
        timezone: 'Africa/Nairobi',
        date_format: 'DD/MM/YYYY',
        is_active: true,
        created_by: userId,
        updated_by: null,
        created_at: new Date(),
        updated_at: new Date(),
        deleted_at: null,
      },
    ]);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('notification_settings', null, {});
    await queryInterface.bulkDelete('system_settings', null, {});
  },
};