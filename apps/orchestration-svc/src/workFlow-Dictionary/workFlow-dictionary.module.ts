import { Module } from "@nestjs/common";
import { WorkflowDictionaryGrpcController } from "./workFlow-dictionary.controller";
import { WorkflowDictionaryService } from "./workFlow-dictionary.service";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";
import { AuditModule } from "@app/shared/audit-log/audit.module";

@Module({
  imports: [GrpcValidationModule,AuditModule],
  controllers: [WorkflowDictionaryGrpcController],
  providers: [WorkflowDictionaryService],
})
export class workFlowDictionaryModule {}
