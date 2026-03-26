import { Module } from '@nestjs/common';
import { ApiEndpointsService } from './api-endpoints.service';
import { ApiEndpointsController } from './api-endpoints.controller';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
  imports:[AuditModule],
  controllers: [ApiEndpointsController],
  providers: [ApiEndpointsService],
})
export class ApiEndpointsModule {}
