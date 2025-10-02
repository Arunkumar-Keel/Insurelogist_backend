import { Module } from '@nestjs/common';
import { MotorMasterController } from './motor-master.controller';
import { MotorMasterService } from './motor-master.service';
import { PrismaService } from '../prisma/prisma.service';
// import { BulkUploadModule } from '@app/shared/uploads/bulk-upload/bulk-upload.module';
import { MmvModule } from './mmv/mmv.module';

@Module({
  // imports: [BulkUploadModule],
  controllers: [MotorMasterController],
  providers: [MotorMasterService, PrismaService],
  imports: [MmvModule]
})
export class MotorMasterModule {}
