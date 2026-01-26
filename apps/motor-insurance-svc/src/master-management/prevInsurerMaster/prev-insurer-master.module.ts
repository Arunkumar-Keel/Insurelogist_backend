import { Module } from "@nestjs/common";
import { InsurerPreviousInsurerService } from "./prev-insurer-master.service";
import { InsurerPreviousInsurerController } from "./prev-insurer-master.controller";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";
import { AuditModule } from "@app/shared/audit-log/audit.module";

@Module({
  imports: [GrpcValidationModule,AuditModule],
  controllers: [InsurerPreviousInsurerController],
  providers: [InsurerPreviousInsurerService],
})
export class PreviousInsurerModule {}
