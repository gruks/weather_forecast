const { Pool } = require('pg');
require('dotenv').config();

// Create PostgreSQL connection pool with better timeout settings
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  },
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000, // Increased from 2000 to 10000
  query_timeout: 30000, // Added query timeout
  statement_timeout: 30000, // Added statement timeout
});

// Test database connection
pool.on('connect', () => {
  console.log('✅ Connected to NeonDB');
});

pool.on('error', (err) => {
  console.error('❌ Unexpected database error:', err);
  process.exit(-1);
});

// Initialize database table
const initDatabase = async () => {
  let client;
  try {
    console.log('🔄 Attempting to connect to NeonDB...');
    console.log('📍 Connection string host:', process.env.DATABASE_URL?.split('@')[1]?.split('/')[0] || 'not found');
    
    client = await pool.connect();
    console.log('✅ Successfully connected to NeonDB');
    
    await client.query(`
      CREATE TABLE IF NOT EXISTS search_history (
        id SERIAL PRIMARY KEY,
        city_name VARCHAR(100) NOT NULL,
        country_code VARCHAR(10),
        temperature DECIMAL(5, 2),
        weather_description VARCHAR(255),
        humidity INTEGER,
        wind_speed DECIMAL(5, 2),
        searched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_searched_at 
      ON search_history(searched_at DESC);
    `);
    
    console.log('✅ Database tables initialized');
  } catch (err) {
    console.error('❌ Error initializing database:', err.message);
    console.error('💡 Troubleshooting tips:');
    console.error('   1. Check your DATABASE_URL in .env file');
    console.error('   2. Ensure connection string ends with ?sslmode=require');
    console.error('   3. Verify your NeonDB project is active');
    console.error('   4. Check your internet connection');
    throw err;
  } finally {
    if (client) client.release();
  }
};

module.exports = { pool, initDatabase };