const bcrypt = require('bcryptjs');

module.exports = {
  async up(queryInterface) {
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash('admin123', salt);

    await queryInterface.bulkInsert('user', [{
      first_name: 'Admin',
      last_name: 'User',
      email: 'admin@decasoft.com',
      password: hashedPassword,
      role: 'admin',
      avatar: '/assets/images/avatars/1.jpg',
      is_active: true,
      created_at: new Date(),
      updated_at: new Date(),
    }, {
      first_name: 'John',
      last_name: 'Doe',
      email: 'john@decasoft.com',
      password: await bcrypt.hash('password123', salt),
      role: 'user',
      avatar: '/assets/images/avatars/2.jpg',
      is_active: true,
      created_at: new Date(),
      updated_at: new Date(),
    }, {
      first_name: 'Jane',
      last_name: 'Smith',
      email: 'jane@decasoft.com',
      password: await bcrypt.hash('password123', salt),
      role: 'manager',
      avatar: '/assets/images/avatars/3.jpg',
      is_active: true,
      created_at: new Date(),
      updated_at: new Date(),
    }], {});
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('user', null, {});
  },
};
