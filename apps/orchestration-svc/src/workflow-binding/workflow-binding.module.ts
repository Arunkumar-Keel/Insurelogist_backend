import { Module } from '@nestjs/common';
import { WorkflowBindingService } from './workflow-binding.service';
import { WorkflowBindingController } from './workflow-binding.controller';
import { PrismaService } from '../prisma/prisma.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { GrpcModule } from '@app/shared/grpc/grpc-module';

@Module({
  imports:[AuditModule,GrpcModule],
  controllers: [WorkflowBindingController],
  providers: [WorkflowBindingService,PrismaService],
})
export class WorkflowBindingModule {}
