import { forwardRef, Module } from '@nestjs/common';
import { MasterManagementModule } from '../master-management.module';
import { GeneralBankService } from './general-bank.service';
import { GeneralBankController } from './general-bank.controller';

@Module({
   imports: [
        forwardRef(() => MasterManagementModule), 
      ],
  controllers: [GeneralBankController],
  providers: [GeneralBankService],
})
export class GeneralBankModule {}
