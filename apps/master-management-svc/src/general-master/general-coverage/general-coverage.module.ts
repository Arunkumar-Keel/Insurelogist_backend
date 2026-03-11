import { Module } from '@nestjs/common';
import { GeneralCoverageService } from './general-coverage.service';
import { GeneralCoverageController } from './general-coverage.controller';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
  imports:[AuditModule],
  controllers: [GeneralCoverageController],
  providers: [GeneralCoverageService],
})
export class GeneralCoverageModule {}
