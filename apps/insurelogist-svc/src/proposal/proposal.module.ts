import { Module } from '@nestjs/common';
import { ProposalController } from './proposal.controller';
import { ProposalService } from './proposal.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { GrpcValidationModule } from '@app/shared/grpc/validation/grpc-validation.module';

@Module({
  imports: [AuditModule, GrpcValidationModule],
  controllers: [ProposalController],
  providers: [ProposalService],
  exports: [ProposalService],
})
export class ProposalModule {}
