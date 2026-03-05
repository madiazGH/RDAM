/**
 * @module config/db
 * @description Pool de conexiones MySQL usando mysql2/promise.
 */
const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT, 10) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'rdam',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  // Devuelve fechas como strings para evitar problemas de timezone
  dateStrings: true,
});

module.exports = pool;
