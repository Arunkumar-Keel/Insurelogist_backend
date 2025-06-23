import { checkDatabaseConnection } from '../utils/dbConnectionCheck.js';
import { handleResponse } from '../../../libs/middlewares/errorMiddleware.js';

const dbCheckMiddleware = async (req, res, next) => {
  if (!(await checkDatabaseConnection())) {
    return handleResponse(res, 500, 'Database connection error', null, true);
  }
  next();
};

export default dbCheckMiddleware;
