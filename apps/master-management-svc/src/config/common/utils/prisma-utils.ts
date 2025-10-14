import { RpcException } from '@nestjs/microservices';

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
    
    console.log(`${entityName} exists`);
    return exists;
  } catch (error) {
    if (error instanceof RpcException) {
      throw error;
    }
    
    console.error(`Error checking ${entityName} existence:`, {
      error: error.message,
      stack: error.stack,
      where,
      entityName
    });
    
    throw new RpcException({ 
      code: 3, 
      message: `Error checking ${entityName} existence: ${error.message}` 
    });
  }
}