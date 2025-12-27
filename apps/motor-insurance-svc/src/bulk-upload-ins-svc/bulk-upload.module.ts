import { Module } from "@nestjs/common";
import { BulkUploadInsurerControllerGrpc } from "./bulk-upload.controller";
import { BulkUploadInsurerService } from "./bulk-upload.service";
import { PrismaService } from "../prisma/prisma.service";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";

@Module({
  imports: [GrpcValidationModule],
  controllers: [BulkUploadInsurerControllerGrpc, GrpcValidationModule],
  providers: [
    BulkUploadInsurerService,
    PrismaService,
    DynamicGrpcValidationService,
  ],
})
export class BulkUploadInsurerModule {}
