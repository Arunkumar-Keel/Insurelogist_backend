import { Module } from '@nestjs/common';
import { MasterManagementModule } from './master-management/master-management.module';
import { PrismaService } from './prisma/prisma.service';

@Module({
  imports: [MasterManagementModule],
  providers: [PrismaService],  
})
export class MotorInsuranceSvcModule {}
