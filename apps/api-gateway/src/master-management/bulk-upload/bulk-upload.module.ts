import { forwardRef, Module } from '@nestjs/common';
import { MasterManagementModule } from '../master-management.module';
import { BulkUploadController } from './bulk-upload.controller';
import { BulkUploadService } from './bulk-upload.service';

@Module({
  imports: [
      forwardRef (() => MasterManagementModule), 
    ],
  controllers: [BulkUploadController],
  providers: [BulkUploadService],
})
export class BulkUploadModule {}
