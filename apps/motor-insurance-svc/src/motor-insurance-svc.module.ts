import { Module } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';
import { MotorInsurerKeyValueCatModule } from './master-management/InsurerKeyValueCategory/insurer-key-value-categ.module';
import { AppConfigModule } from '@app/config';

@Module({
  imports: [AppConfigModule, MasterManagementModule],
  providers: [PrismaService],  
})
export class MotorInsuranceSvcModule {}
