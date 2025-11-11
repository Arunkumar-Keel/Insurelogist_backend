import { Module } from '@nestjs/common';
import { GeneralInsurerService } from './general-insurer.service';
import { GeneralInsurerController } from './general-insurer.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
   imports:[AuditModule],
  controllers: [GeneralInsurerController],
  providers: [GeneralInsurerService,PrismaService],
})
export class GeneralInsurerModule {}
