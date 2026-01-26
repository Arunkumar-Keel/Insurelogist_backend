import { Module } from '@nestjs/common';
import { GeneralBankBranchService } from './general-bank-branch.service';
import { GeneralBankBranchController } from './general-bank-branch.controller';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
    imports:[AuditModule],
  controllers: [GeneralBankBranchController],
  providers: [GeneralBankBranchService],
})
export class GeneralBankBranchModule {}
