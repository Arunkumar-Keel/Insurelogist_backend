import { Module } from '@nestjs/common';
import { MotorMasterModule } from './motor-master/motor-master.module';
import { PrismaService } from './prisma/prisma.service';
import { GeneralMasterModule } from './general-master/general-master.module';
import { AppConfigModule } from '@app/config';
import { BulkUploadModule } from './bulk-upload/bulk-upload.module';
import { AppLoggerModule } from '@app/shared/logger';
import { GrpcHealthModule } from '@app/shared/health-check/health-check.module';
import { ConfigService } from '@nestjs/config';
@Module({
  imports: [
    AppConfigModule,
    MotorMasterModule,
    GeneralMasterModule,
    BulkUploadModule,
    AppLoggerModule,
    GrpcHealthModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        port: Number(config.getOrThrow("GRPC_MASTER_MANAGEMENT_PORT")),
        serviceName: config.getOrThrow("GRPC_MASTER_MANAGEMENT_NAME"),
        // checkIntervalMs: config.get<number>("GRPC_CHECK_INTERVAL"),
        // maxFailures: config.get<number>("GRPC_MAX_FAILURES"),
        // timeoutMs: config.get<number>("GRPC_TIMEOUT"),
        // initialDelayMs: config.get<number>("GRPC_INITIAL_DELAY"),
      }),
    }),
  ],
  providers: [PrismaService],
})
export class MasterManagementModule {}
