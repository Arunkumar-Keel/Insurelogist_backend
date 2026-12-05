import { Module } from "@nestjs/common";
import { InsurerAddonsService } from "./insurer-addons.service";
import { InsurerAddonsController } from "./insurer-addons.controller";
import { AuditModule } from "@app/shared/audit-log/audit.module";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";
import { RedisModule } from "@app/shared/redis/redis.module";

@Module({
  imports: [GrpcValidationModule, AuditModule, RedisModule],
  controllers: [InsurerAddonsController],
  providers: [InsurerAddonsService],
})
export class InsurerAddonsModule {}
