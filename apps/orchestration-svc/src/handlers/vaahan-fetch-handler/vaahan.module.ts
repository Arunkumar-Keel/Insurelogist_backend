import { Module } from '@nestjs/common';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { VaahanFetchHandler } from './vaahan.handler';
import { VaanhanController } from './vaahan.controller';
import { GrpcValidationModule } from '@app/shared';

@Module({
  imports:[AuditModule,GrpcValidationModule],
  controllers: [VaanhanController],
  providers: [VaahanFetchHandler],
  exports: [VaahanFetchHandler],
})
export class VaahanModule {}
