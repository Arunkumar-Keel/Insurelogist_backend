import { RpcException } from '@nestjs/microservices';
import { Logger } from '@nestjs/common';

const logger = new Logger('CheckExistence');

export async function checkExistence<T extends { findUnique: Function }>(
  model: T,
  where: any,
  entityName: string
) {
  try {
    const whereClause = typeof where === 'string' ? { id: where } : where;
      
    const exists = await model.findUnique({ where: whereClause });
    
    if (!exists) {
      console.warn(`${entityName} does not exist with:`, whereClause);
      throw new RpcException({ 
        code: 3, 
        message: `${entityName} does not exist` 
      });
    }
    
    logger.debug(`${entityName} exists`);
    return exists;
  } catch (error) {
    if (error instanceof RpcException) {
      throw error;
    }

     logger.error(
      `Error checking ${entityName} existence: ${error.message}`,
      error.stack ? error.stack.split('\n').slice(0, 3).join('\n') : '',
    );
    
    throw new RpcException({ 
      code: 3, 
      message: `Error checking ${entityName} existence: ${error.message}` 
    });
  }
}