import { Module } from '@nestjs/common';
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
import { MmvModule } from './mmv/mmv.module';
import { GeneralDiscountModule } from './general-discount/general-discount.module';
import { GeneralBankBranchModule } from './generalBankBranch/general-bank-branch.module';
import { MotorBodyStyleModule } from './motor-body-style/motor-body-style.module';
import { GeneralBankModule } from './general-bank/general-bank.module';
import { MotorBodyTypeModule } from './motor-body-type/motor-body-type.module';
import { generalInsurerMasterModule } from './general-insurer/general-insurer.module';
import { BulkUploadModule } from './bulk-upload/bulk-upload.module';
import { HealthKeyValueCategoryModule } from './health-key-value-category/health-key-value-category.module';
import { HealthKeyValueStoreModule } from './health-key-value-store/health-key-value-store.module';
import { GeneralDocumentGatewayModule } from './general-document/general-document.module';
import { GeneralMedicalQuestionsGatewayModule } from './general-medical-questions/general-medical-questions.module';

@Module({
  imports: [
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
    generalInsurerMasterModule,
    BulkUploadModule,
    HealthKeyValueCategoryModule,
    HealthKeyValueStoreModule,
    GeneralDocumentGatewayModule,
    GeneralMedicalQuestionsGatewayModule,
  ]
})
export class MasterManagementModule {}
