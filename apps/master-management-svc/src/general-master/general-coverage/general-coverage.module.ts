import { Module } from '@nestjs/common';
import { GeneralCoverageService } from './general-coverage.service';
import { GeneralCoverageController } from './general-coverage.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
  imports:[AuditModule],
  controllers: [GeneralCoverageController],
  providers: [GeneralCoverageService,PrismaService],
})
export class GeneralCoverageModule {}
