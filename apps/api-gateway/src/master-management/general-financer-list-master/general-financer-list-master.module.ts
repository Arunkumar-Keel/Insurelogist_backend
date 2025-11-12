import { forwardRef, Module } from '@nestjs/common';
import { GeneralFinancerListMasterService } from './general-financer-list-master.service';
import { GeneralFinancerListMasterController } from './general-financer-list-master.controller';
import { MasterManagementModule } from '../master-management.module';
import { FileUploadModule } from '@app/shared/uploads/file-upload/file-upload.module';

@Module({
   imports: [
      forwardRef(() => MasterManagementModule),
      FileUploadModule
    ],
  controllers: [GeneralFinancerListMasterController],
  providers: [GeneralFinancerListMasterService],
})
export class GeneralFinancerListMasterModule {}
