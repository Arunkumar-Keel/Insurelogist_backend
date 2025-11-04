import { forwardRef, Module } from '@nestjs/common';
import { MmvController } from './mmv.controller';
import { MmvService } from './mmv.service';
import { MasterManagementModule } from '../master-management.module';
import { FileUploadModule } from '@app/shared/uploads/file-upload/file-upload.module';

@Module({
  imports: [forwardRef(() => MasterManagementModule) , FileUploadModule],
  controllers: [MmvController],
  providers: [MmvService],
})
export class MmvModule {}
