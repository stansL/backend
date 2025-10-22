const mysql = require('mysql2/promise');

async function checkUserIds() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'fonbvwsf_decadmin',
    password: '*L[=V3UfDteiVD3L',
    database: 'fonbvwsf_decasoft'
  });

  try {
    const [rows] = await connection.execute('SELECT id, name, email FROM Users ORDER BY id');
    console.log('User IDs in database:');
    console.table(rows);
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await connection.end();
  }
}

checkUserIds();