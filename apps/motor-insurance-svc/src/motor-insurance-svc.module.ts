import { Module } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';
import { AppConfigModule } from '@app/config';
import { InsurerFinancerModule } from './master-management/InsurerFinancer/insure-financer.module';
import { MotorInsurerKeyValueCatModule } from './master-management/InsurerKeyValueCategory/insurer-key-value-categ.module';
import { InsuranceKeyValueStoreModule } from './master-management/InsurerKeyValueStore/insurer-key-value-store.module';
import { PreviousInsurerModule } from './master-management/prevInsurerMaster/prev-insurer-master.module';
import { InsurerBankModule } from './master-management/InsurerBank/insurer-bank.module';
import { InsVehBodyTypeModule } from './master-management/InsurerBodyType/Ins-veh-body-type.module';
import { InsVehBodyStyleModule } from './master-management/InsurerBodyStyle/ins-veh-body-style.module';
import { InsurerCountryModule } from './master-management/insurer-country/insurer-country.module';
import { InsurerStateModule } from './master-management/insurer-state/insurer-state.module';
import { InsurerDistrictModule } from './master-management/insurer-district/insurer-district.module';
import { InsurerCityModule } from './master-management/insurer-city/insurer-city.module';
import { InsurerPincodeModule } from './master-management/insurer-pincode/insurer-pincode.module';
import { InsurerRtoMasterModule } from './master-management/insurer-rto-master/insurer-rto-master.module';

@Module({
  imports: [AppConfigModule, InsVehBodyTypeModule, InsVehBodyStyleModule, InsurerBankModule, InsurerFinancerModule, MotorInsurerKeyValueCatModule, InsuranceKeyValueStoreModule, PreviousInsurerModule, InsurerCountryModule,InsurerStateModule,InsurerDistrictModule,InsurerCityModule,InsurerPincodeModule,InsurerRtoMasterModule],
  providers: [PrismaService],  
})
export class MotorInsuranceSvcModule {}
