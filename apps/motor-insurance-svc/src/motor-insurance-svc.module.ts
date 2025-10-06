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
import { InsurerBankBranchModule } from './master-management/InsurerBankBranch/insurer-bank-branch.module';
import { BulkUploadInsurerModule } from './bulk-upload-ins-svc/bulk-upload.module';

@Module({
  imports: [AppConfigModule,InsurerBankBranchModule, InsVehBodyTypeModule, InsVehBodyStyleModule,  InsurerFinancerModule, InsurerBankModule, MotorInsurerKeyValueCatModule, 
    InsuranceKeyValueStoreModule,
     PreviousInsurerModule,
    BulkUploadInsurerModule
  ],
  providers: [PrismaService],  
})
export class MotorInsuranceSvcModule {}
