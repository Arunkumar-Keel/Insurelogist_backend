import { Module } from '@nestjs/common';
import { WorkflowBindingService } from './workflow-binding.service';
import { WorkflowBindingController } from './workflow-binding.controller';
import { PrismaService } from '../prisma-service/prisma.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
  imports:[AuditModule],
  controllers: [WorkflowBindingController],
  providers: [WorkflowBindingService,PrismaService],
})
export class WorkflowBindingModule {}
