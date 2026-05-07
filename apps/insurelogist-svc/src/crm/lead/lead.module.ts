import { Module } from "@nestjs/common";
import { LeadService } from "./lead.service";
import { LeadController } from "./lead.controller";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";
import { ConfigModule } from "@nestjs/config";
import { HttpModule } from "@nestjs/axios";
import { AuditModule } from "@app/shared/audit-log/audit.module";

import { ScheduleModule } from "@nestjs/schedule";
import { NotificationModule } from "../../notification/notification.module";
import { LeadExpiryProcessor } from "./lead-expiry.processor";
import { RedisModule } from "@app/shared/redis/redis.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    HttpModule,
    GrpcValidationModule,
    AuditModule,
    ScheduleModule.forRoot(),
    NotificationModule,
    RedisModule,
  ],
  controllers: [LeadController],
  providers: [LeadService, LeadExpiryProcessor],
  exports: [LeadService],
})
export class LeadModule {}
