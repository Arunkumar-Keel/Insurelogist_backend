import { Module } from '@nestjs/common';
import { MotorMasterModule } from './motor-master/motor-master.module';
import { PrismaService } from './prisma/prisma.service';
import { GeneralMasterModule } from './general-master/general-master.module';
import { AppConfigModule } from '@app/config';
import { BulkUploadModule } from './bulk-upload/bulk-upload.module';
import { AppLoggerModule } from '@app/shared/logger';
@Module({
  imports: [
    AppConfigModule, 
    MotorMasterModule, 
    GeneralMasterModule, 
    BulkUploadModule,
    AppLoggerModule
  ],
  providers: [PrismaService],  
  
})
export class MasterManagementModule {}
