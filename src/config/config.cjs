require('dotenv').config();

module.exports = {
  development: {
    username: process.env.DB_USER || 'fonbvwsf_decadmin',
    password: process.env.DB_PASS || '*L[=V3UfDteiVD3L',
    database: process.env.DB_NAME || 'fonbvwsf_decasoft',
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',
    logging: console.log,
  },
  test: {
    username: process.env.DB_USER || 'fonbvwsf_decadmin',
    password: process.env.DB_PASS || '*L[=V3UfDteiVD3L',
    database: `${process.env.DB_NAME || 'fonbvwsf_decasoft'}_test`,
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',
    logging: false,
  },
  production: {
    username: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',
    logging: false,
    pool: {
      max: 20,
      min: 5,
      acquire: 60000,
      idle: 10000,
    },
  },
};
