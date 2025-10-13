import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';

export function handlePrismaError(error: any, entityName = 'Record') {
  if (!error) {
    throw new RpcException({ code: status.INTERNAL, message: 'Unknown error occurred' });
  }

  switch (error.code) {
    case 'P2002':
      const target = Array.isArray(error.meta?.target)
        ? (error.meta?.target as string[]).join(', ')
        : 'field';
      throw new RpcException({
        code: status.ALREADY_EXISTS,
        message: `${entityName} with this ${target} already exists`,
      });

    case 'P2003':
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Referenced entity does not exist. Please check related foreign keys.`,
      });

    case 'P2025':
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `${entityName} not found for the requested operation`,
      });

    default:
      // Catch validation, Prisma client errors, or others
      const prismaClientErrors = [
        'P1000', 'P1001', 'P1002', 'P1010', 'P1011', 'P1012',
      ];

      if (prismaClientErrors.includes(error.code)) {
        throw new RpcException({
          code: status.UNAVAILABLE,
          message: `Database connection error: ${error.message || error.code}`,
        });
      }

      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || 'Internal server error',
      });
  }
}


