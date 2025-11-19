import { Module } from '@nestjs/common';
import { ApiEndpointsService } from './api-endpoints.service';
import { ApiEndpointsController } from './api-endpoints.controller';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { PrismaService } from '../prisma-service/prisma.service';

@Module({
  imports:[AuditModule],
  controllers: [ApiEndpointsController],
  providers: [ApiEndpointsService,PrismaService],
})
export class ApiEndpointsModule {}
