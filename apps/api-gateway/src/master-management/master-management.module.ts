import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { MasterManagementController } from './master-management.controller';
import { MasterManagementService } from './master-management.service';
import { StateModule } from './state/state.module';
import { CountryModule } from './country/country.module';
import { DistrictModule } from './district/district.module';
import { CityModule } from './city/city.module';
import { PincodeModule } from './pincode/pincode.module';
import { RtoModule } from './rto/rto.module';
import { GeneralKeyValueCategoryModule } from './general-key-value-category/general-key-value-category.module';
import { GeneralKeyValueStoreModule } from './general-key-value-store/general-key-value-store.module';
import { GeneralFinancerListMasterModule } from './general-financer-list-master/general-financer-list-master.module';
import { GeneralAddonsModule } from './general-addons/general-addons.module';
import { MotorKeyValueCategoryModule } from './motor-key-value-category/motor-key-value-category.module';
import { MotorKeyValueStoreModule } from './motor-key-value-store/motor-key-value-store.module';
import { CoverageModule } from './coverage/coverage.module';
import { ConfigService } from '@nestjs/config';
import { MmvModule } from './mmv/mmv.module';
import { GeneralDiscountModule } from './general-discount/general-discount.module';
import { GeneralBankBranchModule } from './generalBankBranch/general-bank-branch.module';
import { MotorBodyStyleModule } from './motor-body-style/motor-body-style.module';
import { GeneralBankModule } from './general-bank/general-bank.module';
import { MotorBodyTypeModule } from './motor-body-type/motor-body-type.module';
import { generalInsurerMasterModule } from './general-insurer/general-insurer.module';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'MASTER_MANAGEMENT',        
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => {
          const host = configService.get<string>('GRPC_MASTER_MANAGEMENT_HOST');
          const port = configService.get<number>('GRPC_MASTER_MANAGEMENT_PORT');
          const url = `${host}:${port}`;                            

          return {
            transport: Transport.GRPC,
            options: {
              package: 'masters',
              protoPath: join(process.cwd(), 'proto/master.proto'),
              url,
            },
          };
        },
      },
    ]),
    StateModule,
    CountryModule,
    DistrictModule,
    CityModule,
    PincodeModule,
    RtoModule,
    GeneralKeyValueCategoryModule,
    GeneralKeyValueStoreModule,
    GeneralFinancerListMasterModule,
    GeneralAddonsModule,
    MotorKeyValueCategoryModule,
    MotorKeyValueStoreModule,
    CoverageModule,
    MmvModule,
    GeneralDiscountModule,
    GeneralBankBranchModule,
    MotorBodyStyleModule,
    GeneralBankModule,
    MotorBodyTypeModule,
    generalInsurerMasterModule
  ],
  controllers: [MasterManagementController],
  providers: [MasterManagementService],
  exports: [
    ClientsModule,            
    MasterManagementService,
  ],
})
export class MasterManagementModule {}
