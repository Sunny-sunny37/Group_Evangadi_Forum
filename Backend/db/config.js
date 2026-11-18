import mysql from "mysql2/promise";
import dotenv from "dotenv";
dotenv.config();

const dbConfig = mysql.createPool({
  host: (process.env.DB_HOST || "localhost").trim(),
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
  port: process.env.DB_PORT || 3306,
});

export default dbConfig;
