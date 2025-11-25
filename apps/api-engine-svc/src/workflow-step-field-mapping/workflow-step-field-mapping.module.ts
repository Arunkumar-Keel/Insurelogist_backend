import { Module } from '@nestjs/common';
import { WorkflowStepFieldMappingService } from './workflow-step-field-mapping.service';
import { WorkflowStepFieldMappingController } from './workflow-step-field-mapping.controller';
import { PrismaService } from '../prisma-service/prisma.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
  imports:[AuditModule],
  controllers: [WorkflowStepFieldMappingController],
  providers: [WorkflowStepFieldMappingService,PrismaService],
})
export class WorkflowStepFieldMappingModule {}
