import { Module } from '@nestjs/common';
import { ProposalController } from './proposal.controller';
import { ProposalService } from './proposal.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { GrpcValidationModule } from '@app/shared/grpc/validation/grpc-validation.module';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from '../prisma-service/prisma.module';
import { PolicyUploadService } from './policy-upload.service';
import { PolicyUploadProcessor } from './policy-upload.processor';

@Module({
  imports: [
    AuditModule,
    GrpcValidationModule,
    HttpModule,
    ConfigModule,
    PrismaModule,
  ],
  controllers: [ProposalController],
  providers: [ProposalService, PolicyUploadService, PolicyUploadProcessor],
  exports: [ProposalService, PolicyUploadService],
})
export class ProposalModule {}
