import { Module } from '@nestjs/common';
import { ApiOperationService } from './api-operation.service';
import { ApiOperationController } from './api-operation.controller';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
  imports:[AuditModule],
  controllers: [ApiOperationController],
  providers: [ApiOperationService],
})
export class ApiOperationModule {}
