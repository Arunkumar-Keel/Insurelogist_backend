import { forwardRef, Module } from '@nestjs/common';
import { MasterManagementModule } from '../master-management.module';
import { GeneralBankBranchController } from './general-bank-branch.controller';
import { GeneralBankBranchService } from './general-banl-branch.service';

@Module({
   imports: [
        forwardRef(() => MasterManagementModule), 
      ],
  controllers: [GeneralBankBranchController],
  providers: [GeneralBankBranchService],
})
export class GeneralBankBranchModule {}
