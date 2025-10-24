import { Module } from '@nestjs/common';
import { MotorMasterController } from './motor-master.controller';
import { MotorMasterService } from './motor-master.service';
import { PrismaService } from '../prisma/prisma.service';
import { MotorKeyValueCategoryModule } from './motor-key-value-category/motor-key-value-category.module';
import { MotorKeyValueStoreModule } from './motor-key-value-store/motor-key-value-store.module';
// import { BulkUploadModule } from '@app/shared/uploads/bulk-upload/bulk-upload.module';
import { MmvModule } from './mmv/mmv.module';
import { BodyTypeModule } from './body-type/body-type.module';
import { BodyStyleModule } from './body-style/body-style.module';

@Module({
imports:[MotorKeyValueCategoryModule,MotorKeyValueStoreModule,MmvModule, BodyTypeModule, BodyStyleModule],
  // imports: [BulkUploadModule],
  controllers: [MotorMasterController],
  providers: [MotorMasterService, PrismaService],  
})
export class MotorMasterModule {}
