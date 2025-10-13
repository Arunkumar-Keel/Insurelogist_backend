import { RpcException } from '@nestjs/microservices';
import { PrismaClient, Prisma } from '@prisma/client';

export async function checkExistence<T extends { findUnique: Function }>(
  model: T,
  where: any,
  entityName: string
) {
  const exists = await model.findUnique({ where });
  if (!exists) {
    throw new RpcException({ code: 3, message: `${entityName} does not exist` });
  }
  return exists;
}
