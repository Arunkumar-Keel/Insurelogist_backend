import { DynamicGrpcValidationService } from "../../../../libs/grpc/dynamic-grpc-validation.service";
import { PrismaService } from "../prisma/prisma.service";
import * as PrismaClient from '@prisma/client';

export interface HandlerContext {
  prisma: PrismaService | PrismaClient.Prisma.TransactionClient;
  grpcValidator: DynamicGrpcValidationService;
}

export type BulkUploadHandler = (ctx: HandlerContext, row: any) => Promise<any>;