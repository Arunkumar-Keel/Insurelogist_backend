import db from "../database/models/index.js";
const { sequelize } = db;

export const checkDatabaseConnection = async () => {
  try {
    await sequelize.authenticate();
    console.log("Database connection has been established successfully.");
    return true;
  } catch (error) {
    console.error("Unable to connect to the database:", error.message);
    return false;
  }
};

// Close the database connection
export const closeDatabaseConnection = async () => {
  try {
    await sequelize.close();
    console.log("Database connection has been closed successfully.");
  } catch (error) {
    console.error("Failed to close the database connection:", error.message);
  }
};