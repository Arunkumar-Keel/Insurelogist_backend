import { Module } from '@nestjs/common';
import { MotorMasterModule } from './motor-master/motor-master.module';
import { PrismaService } from './prisma/prisma.service';
import { GeneralMasterModule } from './general-master/general-master.module';

@Module({
  imports: [MotorMasterModule, GeneralMasterModule],
  providers: [PrismaService],  
})
export class MasterManagementModule {}
