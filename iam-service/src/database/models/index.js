import fs from "fs";
import path from "path";
import { Sequelize } from "sequelize";
import { fileURLToPath, pathToFileURL } from "url";
import configFile from "../config/config.cjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const basename = path.basename(__filename);
const env = process.env.NODE_ENV || "development";
const config = configFile[env];
const db = {};

const sequelize = config.use_env_variable
  ? new Sequelize(process.env[config.use_env_variable], config)
  : new Sequelize(config.database, config.username, config.password, config);

const modelFiles = fs
  .readdirSync(__dirname)
  .filter((file) => file.endsWith(".cjs") && file !== basename && !file.includes(".test.js"));

const importModels = async () => {    
  
  for (const file of modelFiles) {
    const modelPath = pathToFileURL(path.join(__dirname, file)).href;
    console.log(`Loading model: ${modelPath}`);

    const module = await import(modelPath);            
    
    if (module.default) {
      const model = module.default(sequelize, Sequelize.DataTypes);
      db[model.name] = model;
    } else {
      console.warn(`Skipping ${file}: No valid model found.`);
    }
  }

  Object.values(db).forEach((model) => {
    if (model.associate) {
      model.associate(db);
    }
  });

  db.sequelize = sequelize;
  db.Sequelize = Sequelize;
};

await importModels();

export default db;
