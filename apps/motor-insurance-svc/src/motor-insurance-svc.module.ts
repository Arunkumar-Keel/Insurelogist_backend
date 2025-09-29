import { Module } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';
import { AppConfigModule } from '@app/config';
import { InsurerFinancerModule } from './master-management/InsurerFinancer/insure-financer.module';
import { MotorInsurerKeyValueCatModule } from './master-management/InsurerKeyValueCategory/insurer-key-value-categ.module';
import { InsuranceKeyValueStoreModule } from './master-management/InsurerKeyValueStore/insurer-key-value-store.module';
import { PreviousInsurerModule } from './master-management/prevInsurerMaster/prev-insurer-master.module';

@Module({
  imports: [AppConfigModule, InsurerFinancerModule, MotorInsurerKeyValueCatModule, InsuranceKeyValueStoreModule, PreviousInsurerModule],
  providers: [PrismaService],  
})
export class MotorInsuranceSvcModule {}
