import { Module } from "@nestjs/common";
import { PrismaService } from "./prisma/prisma.service";
import { AppConfigModule } from "@app/config";
import { InsurerFinancerModule } from "./master-management/InsurerFinancer/insure-financer.module";
import { MotorInsurerKeyValueCatModule } from "./master-management/InsurerKeyValueCategory/insurer-key-value-categ.module";
import { InsuranceKeyValueStoreModule } from "./master-management/InsurerKeyValueStore/insurer-key-value-store.module";
import { PreviousInsurerModule } from "./master-management/prevInsurerMaster/prev-insurer-master.module";
import { InsurerBankModule } from "./master-management/InsurerBank/insurer-bank.module";
import { InsVehBodyTypeModule } from "./master-management/InsurerBodyType/Ins-veh-body-type.module";
import { InsVehBodyStyleModule } from "./master-management/InsurerBodyStyle/ins-veh-body-style.module";
import { InsurerBankBranchModule } from "./master-management/InsurerBankBranch/insurer-bank-branch.module";
import { BulkUploadInsurerModule } from "./bulk-upload-ins-svc/bulk-upload.module";
import { InsurerCityModule } from "./master-management/insurer-city/insurer-city.module";
import { InsurerCountryModule } from "./master-management/insurer-country/insurer-country.module";
import { InsurerDistrictModule } from "./master-management/insurer-district/insurer-district.module";
import { InsurerPincodeModule } from "./master-management/insurer-pincode/insurer-pincode.module";
import { InsurerRtoMasterModule } from "./master-management/insurer-rto-master/insurer-rto-master.module";
import { InsurerStateModule } from "./master-management/insurer-state/insurer-state.module";
import { InsurerMakeModule } from "./master-management/insurer-make/insurer-make.module";
import { InsurerModelModule } from "./master-management/insurer-model/insurer-veh-model.module";
import { InsurerAddonsModule } from "./master-management/insurer-addons/insurer-addons.module";
import { InsurerCoverageModule } from "./master-management/insurer-coverage/insurer-coverage.module";
import { InsurerDiscountModule } from "./master-management/insurer-discount/insurer-discount.module";
import { InsurerVehicleVariantModule } from "./master-management/insurer-vechicle-variant/insurer-vehicle-module";
import { AppLoggerModule } from "@app/shared/logger";
import { GrpcValidationModule } from "@app/shared/grpc/validation/grpc-validation.module";
import { PrismaModule } from "./prisma/prisma.module";
import { GrpcHealthModule } from "@app/shared/health-check/health-check.module";
import { ConfigService } from "@nestjs/config";
import { InsurerMedicalQuestionsModule } from './master-management/insurer-medical-questions/insurer-medical-questions.module';

@Module({
  imports: [
    AppConfigModule,
    GrpcValidationModule,
    InsurerBankBranchModule,
    InsVehBodyTypeModule,
    InsVehBodyStyleModule,
    InsurerFinancerModule,
    InsurerBankModule,
    MotorInsurerKeyValueCatModule,
    InsuranceKeyValueStoreModule,
    InsurerCityModule,
    InsurerCountryModule,
    InsurerDistrictModule,
    InsurerPincodeModule,
    InsurerRtoMasterModule,
    InsurerStateModule,
    PreviousInsurerModule,
    BulkUploadInsurerModule,
    InsurerMakeModule,
    InsurerModelModule,
    InsurerAddonsModule,
    InsurerCoverageModule,
    InsurerDiscountModule,
    InsurerVehicleVariantModule,
    AppLoggerModule,
    PrismaModule,
    GrpcHealthModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        port: Number(config.getOrThrow("GRPC_MOTOR_INSURANCE_PORT")),
        serviceName: config.getOrThrow("GRPC_MOTOR_INSURANCE_NAME"),
        // checkIntervalMs: config.get<number>("GRPC_CHECK_INTERVAL"),
        // maxFailures: config.get<number>("GRPC_MAX_FAILURES"),
        // timeoutMs: config.get<number>("GRPC_TIMEOUT"),
        // initialDelayMs: config.get<number>("GRPC_INITIAL_DELAY"),
      }),
    }),
    InsurerMedicalQuestionsModule,
  ],
  providers: [PrismaService],
})
export class MotorInsuranceSvcModule {}
