import { Module } from '@nestjs/common';
import { GeneralMasterController } from './general-master.controller';
import { GeneralMasterService } from './general-master.service';
import { CountryModule } from './country/country.module';
import { StateModule } from './state/state.module';
import { DistrictModule } from './district/district.module';
import { CityModule } from './city/city.module';
import { PincodeModule } from './pincode/pincode.module';
import { RtoModule } from '../motor-master/rto/rto.module';
import { GeneralKeyValueCategoryModule } from './general-key-value-category/general-key-value-category.module';
import { GeneralKeyValueStoreModule } from './general-key-value-store/general-key-value-store.module';
import { GeneralFinancerListMasterModule } from './general-financer-list-master/general-financer-list-master.module';
import { GeneralAddonsModule } from './general-addons/general-addons.module';
import { GeneralCoverageModule } from './general-coverage/general-coverage.module';
import { GeneralDiscountModule } from './general-discount/general-discount.module';
import { GeneralBankModule } from './general-bank/general-bank.module';
import { GeneralInsurerModule } from './general-insurer/general-insurer.module';
import { GeneralBankBranchModule } from './general-bank-branch/general-bank-branch.module';
import { GeneralDocumentModule } from './general-document/general-document.module';
import { PrismaModule } from '../prisma/prisma.module';
import { GeneralMedicalQuestionsModule } from './general-medical-questions/general-medical-questions.module';

@Module({
  imports:[CountryModule, StateModule, DistrictModule, CityModule, PincodeModule, RtoModule, GeneralKeyValueCategoryModule, GeneralKeyValueStoreModule, GeneralFinancerListMasterModule, GeneralAddonsModule, GeneralCoverageModule, GeneralDiscountModule, GeneralBankModule, GeneralInsurerModule, GeneralBankBranchModule, GeneralDocumentModule, PrismaModule, GeneralMedicalQuestionsModule],
  controllers: [GeneralMasterController],
  providers: [GeneralMasterService],
})
export class GeneralMasterModule {}
