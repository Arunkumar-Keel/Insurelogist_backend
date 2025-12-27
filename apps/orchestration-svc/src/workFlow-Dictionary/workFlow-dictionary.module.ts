import { Module } from "@nestjs/common";
import { WorkflowDictionaryGrpcController } from "./workFlow-dictionary.controller";
import { WorkflowDictionaryService } from "./workFlow-dictionary.service";
import { PrismaService } from "../prisma/prisma.service";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule],
  controllers: [WorkflowDictionaryGrpcController],
  providers: [WorkflowDictionaryService, PrismaService],
})
export class workFlowDictionaryModule {}
