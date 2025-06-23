import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const db = new pg.Pool({
  user: process.env.PG_DB_USERNAME,
  host: process.env.PG_HOST,
  database: process.env.PG_DATABASE,
  password: process.env.PG_DB_PASSWORD,
  port: process.env.PG_PORT,
//   ssl: {
//     rejectUnauthorized: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false
//   }
});
db.connect()
.then(() => console.log("connected to PostgreSQL"))
.catch((err) => console.error("PostgreSQL Connection Error:", err));

export default db;
