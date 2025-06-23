const path = require("path");
require('dotenv').config({ path: path.resolve(__dirname, '../../.env.development') }); //for seeders/migrations

module.exports = {
  development: {
    username: process.env.PG_DB_USERNAME,
    password: process.env.PG_DB_PASSWORD,
    database: process.env.PG_DATABASE,
    host: process.env.PG_HOST,
    dialect: "postgres",
    migrationStorage: "sequelize",
    migrationStorageTableName: "sequelize_meta",
    migrationStoragePath: path.resolve(__dirname, "../database/migrations"),
    seederStorage: "sequelize",
    seederStorageTableName: "sequelize_data",
    seederStoragePath: path.resolve(__dirname, "../database/seeders"),
    logging: true,
  },
  test: {
    username: "root",
    password: null,
    database: "database_test",
    host: "127.0.0.1",
    dialect: "mysql",
  },
  production: {
    username: "root",
    password: null,
    database: "database_production",
    host: "127.0.0.1",
    dialect: "mysql",
  },
};