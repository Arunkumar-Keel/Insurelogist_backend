import { Module } from "@nestjs/common";
import { InsuranceKeyValueStoreController } from "./insurer-key-value-store.controller";
import { InsuranceKeyValueStoreService } from "./insurer-key-value-store.service";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";

@Module({
  imports: [GrpcValidationModule, AuditModule],
  controllers: [InsuranceKeyValueStoreController],
  providers: [InsuranceKeyValueStoreService],
})
export class InsuranceKeyValueStoreModule {}
