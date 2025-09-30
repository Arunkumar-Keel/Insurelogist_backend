import { forwardRef, Module } from '@nestjs/common';
import { GeneralFinancerListMasterService } from './general-financer-list-master.service';
import { GeneralFinancerListMasterController } from './general-financer-list-master.controller';
import { MasterManagementModule } from '../master-management.module';

@Module({
   imports: [
      forwardRef(() => MasterManagementModule),
    ],
  controllers: [GeneralFinancerListMasterController],
  providers: [GeneralFinancerListMasterService],
})
export class GeneralFinancerListMasterModule {}
