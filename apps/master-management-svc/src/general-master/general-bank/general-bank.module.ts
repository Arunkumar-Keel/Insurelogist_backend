import { Module } from '@nestjs/common';
import { GeneralBankService } from './general-bank.service';
import { GeneralBankController } from './general-bank.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
    imports:[AuditModule],
  controllers: [GeneralBankController],
  providers: [GeneralBankService,PrismaService],
})
export class GeneralBankModule {}
