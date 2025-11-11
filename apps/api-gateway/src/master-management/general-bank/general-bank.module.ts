import { forwardRef, Module } from '@nestjs/common';
import { MasterManagementModule } from '../master-management.module';
import { GeneralBankService } from './general-bank.service';
import { GeneralBankController } from './general-bank.controller';
import { FileUploadModule } from '@app/shared/uploads/file-upload/file-upload.module';

@Module({
   imports: [
        forwardRef(() => MasterManagementModule), 
        FileUploadModule
      ],
  controllers: [GeneralBankController],
  providers: [GeneralBankService],
})
export class GeneralBankModule {}
