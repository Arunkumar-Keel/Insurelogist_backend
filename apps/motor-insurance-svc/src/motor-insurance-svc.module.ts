import { Module } from '@nestjs/common';
import { MasterManagementModule } from './master-management/master-management.module';
// import { PrismaService } from './prisma/prisma.service';
import { AppConfigModule } from '@app/config';

@Module({
  imports: [AppConfigModule, MasterManagementModule],
  // providers: [PrismaService],  
})
export class MotorInsuranceSvcModule {}
