import { Module } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';
import { MotorInsurerKeyValueCatModule } from './master-management/InsurerKeyValueCategory/insurer-key-value-categ.module';

@Module({
  imports: [MotorInsurerKeyValueCatModule],
  providers: [PrismaService],  
})
export class MotorInsuranceSvcModule {}
