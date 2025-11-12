import { forwardRef, Module } from '@nestjs/common';
import { MasterManagementModule } from '../master-management.module';
import { insurerMastserController } from './general-insurer.controller';
import { InsurerMasterService } from './general-insurer.service';
import { FileUploadModule } from '@app/shared/uploads/file-upload/file-upload.module';


@Module({
   imports: [
      forwardRef(() => MasterManagementModule),
      FileUploadModule
    ],
  controllers: [insurerMastserController],
  providers: [InsurerMasterService],
})
export class generalInsurerMasterModule {}
