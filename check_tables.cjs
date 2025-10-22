const mysql = require('mysql2/promise');

async function checkTables() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'fonbvwsf_decadmin',
    password: '*L[=V3UfDteiVD3L',
    database: 'fonbvwsf_decasoft'
  });

  try {
    // Check if notification_settings table exists and its structure
    const [notificationExists] = await connection.execute(`
      SELECT COUNT(*) as count FROM information_schema.tables 
      WHERE table_schema = 'fonbvwsf_decasoft' AND table_name = 'notification_settings'
    `);
    
    console.log('notification_settings exists:', notificationExists[0].count > 0);
    
    if (notificationExists[0].count > 0) {
      const [notificationStructure] = await connection.execute('DESCRIBE notification_settings');
      console.log('notification_settings structure:', JSON.stringify(notificationStructure, null, 2));
    }

    // Check if system_settings table exists and its structure
    const [systemExists] = await connection.execute(`
      SELECT COUNT(*) as count FROM information_schema.tables 
      WHERE table_schema = 'fonbvwsf_decasoft' AND table_name = 'system_settings'
    `);
    
    console.log('system_settings exists:', systemExists[0].count > 0);
    
    if (systemExists[0].count > 0) {
      const [systemStructure] = await connection.execute('DESCRIBE system_settings');
      console.log('system_settings structure:', JSON.stringify(systemStructure, null, 2));
    }

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await connection.end();
  }
}

checkTables();