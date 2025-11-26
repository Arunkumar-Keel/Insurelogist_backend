import { DynamicGrpcValidationService } from "../../../../libs/grpc/dynamic-grpc-validation.service";

export interface HandlerContext {
  prisma: any;
  grpcValidator: DynamicGrpcValidationService;
}

export type BulkUploadHandler = (ctx: HandlerContext, row: any) => Promise<any>;