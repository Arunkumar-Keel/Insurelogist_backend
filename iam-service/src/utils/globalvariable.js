import { exec } from 'child_process';
import fs from 'fs';
import dbQuery from './dbQuery.js';
import { checkDatabaseConnection } from './dbConnectionCheck.js';

export default async (server) => {    
    global.childprocess = { exec };
    global.fs = fs;
    global.dbQuery = dbQuery;
    global.dbConnection = await checkDatabaseConnection();
};
