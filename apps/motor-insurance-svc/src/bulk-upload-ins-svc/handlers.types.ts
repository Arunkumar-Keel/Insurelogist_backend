import { DynamicGrpcValidationService } from "../../../../libs/grpc/dynamic-grpc-validation.service";
import { PrismaService } from "../prisma/prisma.service";
import { Prisma } from '@prisma/client-motor';

export interface HandlerContext {
  prisma: PrismaService | Prisma.TransactionClient;
  grpcValidator: DynamicGrpcValidationService;
}

export type BulkUploadHandler = (ctx: HandlerContext, row: any) => Promise<any>;