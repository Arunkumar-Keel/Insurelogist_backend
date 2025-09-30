import { Module } from '@nestjs/common';
import { MotorMasterModule } from './motor-master/motor-master.module';
import { PrismaService } from './prisma/prisma.service';
import { GeneralMasterModule } from './general-master/general-master.module';
import { AppConfigModule } from '@app/config';
// import { BulkUploadModule } from '@app/shared/uploads/bulk-upload/bulk-upload.module';
@Module({
  imports: [
    AppConfigModule, 
    MotorMasterModule, 
    GeneralMasterModule, 
  ],
  providers: [PrismaService],  
  
})
export class MasterManagementModule {}
