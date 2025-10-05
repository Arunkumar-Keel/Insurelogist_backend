import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';

export function handlePrismaError(error: any, entityName = 'Record') {
  if (!error) throw new RpcException({ code: status.INTERNAL, message: 'Unknown error' });

  // Unique constraint
  if (error.code === 'P2002') {
    const target = Array.isArray(error.meta?.target)
      ? (error.meta?.target as string[]).join(', ')
      : 'field';
    throw new RpcException({
      code: status.ALREADY_EXISTS,
      message: `${entityName} with this ${target} already exists`,
    });
  }

  // Foreign key violation
  if (error.code === 'P2003') {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `Referenced entity does not exist. Please check related foreign keys.`,
    });
  }

  // Record not found for update/delete
  if (error.code === 'P2025') {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `${entityName} not found for the requested operation`,
    });
  }

  // Fallback
  throw new RpcException({
    code: status.INTERNAL,
    message: error.message || 'Internal server error',
  });
}
