import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MotorKeyValueCategoryModule } from './motor-key-value-category/motor-key-value-category.module';
import { MotorKeyValueStoreModule } from './motor-key-value-store/motor-key-value-store.module';
// import { BulkUploadModule } from '@app/shared/uploads/bulk-upload/bulk-upload.module';
import { MmvModule } from './mmv/mmv.module';
import { BodyTypeModule } from './body-type/body-type.module';
import { BodyStyleModule } from './body-style/body-style.module';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
imports:[MotorKeyValueCategoryModule,MotorKeyValueStoreModule,MmvModule, BodyTypeModule, BodyStyleModule,PrismaModule],
  // imports: [BulkUploadModule],
  providers: [ PrismaService],  
})
export class MotorMasterModule {}
