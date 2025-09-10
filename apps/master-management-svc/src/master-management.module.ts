import { Module } from '@nestjs/common';
import { MotorMasterModule } from './motor-master/motor-master.module';
import { PrismaService } from './prisma/prisma.service';

@Module({
  imports: [MotorMasterModule],
  providers: [PrismaService],  
})
export class MasterManagementModule {}
