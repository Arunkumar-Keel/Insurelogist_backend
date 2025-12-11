import { Module } from '@nestjs/common';
import { WorkflowStepFieldMappingService } from './workflow-step-field-mapping.service';
import { WorkflowStepFieldMappingController } from './workflow-step-field-mapping.controller';
import { PrismaService } from '../prisma/prisma.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { GrpcModule } from '@app/shared/grpc/grpc-module';

@Module({
  imports:[AuditModule,GrpcModule],
  controllers: [WorkflowStepFieldMappingController],
  providers: [WorkflowStepFieldMappingService,PrismaService],
})
export class WorkflowStepFieldMappingModule {}
