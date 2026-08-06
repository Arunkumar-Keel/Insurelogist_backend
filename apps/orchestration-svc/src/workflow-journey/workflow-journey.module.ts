import { Module } from '@nestjs/common';
import { WorkflowJourneyService } from './workflow-journey.service';
import { WorkflowJourneyController } from './workflow-journey.controller';
import { GrpcValidationModule } from '@app/shared/grpc/validation/grpc-validation.module';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { PrismaService } from '../prisma/prisma.service';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';

@Module({
  imports: [GrpcValidationModule, AuditModule],
  controllers: [WorkflowJourneyController],
  providers: [WorkflowJourneyService, PrismaService, RepositoryService],
  exports: [WorkflowJourneyService],
})
export class WorkflowJourneyModule {}
