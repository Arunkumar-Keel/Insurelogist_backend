import { Module } from '@nestjs/common';
import { MotorMasterController } from './motor-master.controller';
import { MotorMasterService } from './motor-master.service';
import { PrismaService } from '../prisma/prisma.service';
import { MotorKeyValueCategoryModule } from './motor-key-value-category/motor-key-value-category.module';
import { MotorKeyValueStoreModule } from './motor-key-value-store/motor-key-value-store.module';
// import { BulkUploadModule } from '@app/shared/uploads/bulk-upload/bulk-upload.module';
import { MmvModule } from './mmv/mmv.module';

@Module({
imports:[MotorKeyValueCategoryModule,MotorKeyValueStoreModule],
  // imports: [BulkUploadModule],
  controllers: [MotorMasterController],
  providers: [MotorMasterService, PrismaService],
  imports: [MmvModule]
})
export class MotorMasterModule {}
