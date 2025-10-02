import { Module } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';
import { AppConfigModule } from '@app/config';
import { InsurerFinancerModule } from './master-management/InsurerFinancer/insure-financer.module';
import { MotorInsurerKeyValueCatModule } from './master-management/InsurerKeyValueCategory/insurer-key-value-categ.module';
import { InsuranceKeyValueStoreModule } from './master-management/InsurerKeyValueStore/insurer-key-value-store.module';
import { PreviousInsurerModule } from './master-management/prevInsurerMaster/prev-insurer-master.module';
import { InsurerCountryModule } from './master-management/insurer-country/insurer-country.module';
import { InsurerStateModule } from './master-management/insurer-state/insurer-state.module';
import { InsurerDistrictModule } from './master-management/insurer-district/insurer-district.module';

@Module({
  imports: [AppConfigModule, InsurerFinancerModule, MotorInsurerKeyValueCatModule, InsuranceKeyValueStoreModule, PreviousInsurerModule, InsurerCountryModule,InsurerStateModule,InsurerDistrictModule],
  providers: [PrismaService],  
})
export class MotorInsuranceSvcModule {}
