import { Module } from '@nestjs/common';
import { MotorMasterController } from './motor-master.controller';
import { MotorMasterService } from './motor-master.service';
import { MasterManagementModule } from '../master-management.module';
import { PrismaService } from '../prisma/prisma.service';
// import { BulkUploadModule } from '@app/shared/uploads/bulk-upload/bulk-upload.module';

@Module({
  // imports: [BulkUploadModule],
  controllers: [MotorMasterController],
  providers: [MotorMasterService, PrismaService]
})
export class MotorMasterModule {}
