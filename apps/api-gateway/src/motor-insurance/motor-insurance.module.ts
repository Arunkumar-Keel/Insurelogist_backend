import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { InsurerFinancerController } from '../motor-insurance/insurerFinancer/insurer-financer.controller';
import { InsurerFinancerService } from '../motor-insurance/insurerFinancer/insurer-financer.service';
import { InsuranceKeyValueCatController } from '../motor-insurance/insurerKeyValueCategory/insur-key-value-cat.controller';
import { InsuranceKeyValueCatService } from '../motor-insurance/insurerKeyValueCategory/insur-key-value-cat.service';
import { InsuranceKeyValueStoreController } from '../motor-insurance/insurerkeyValueStore/insur-key-value-store.controller';
import { InsuranceKeyValueStoreService } from '../motor-insurance/insurerkeyValueStore/insur-key-value-store.service';
import { InsurerPreviousInsurerController } from '../motor-insurance/prevInsurerMaster/prev-insurer-master.controller';
import { InsurerPreviousInsurerService } from '../motor-insurance/prevInsurerMaster/prev-insurer-master.service';
import { ConfigService } from '@nestjs/config';
import { InsurerCountryController } from './insurer-country/insurer-country.controller';
import { InsurerCountryService } from './insurer-country/insurer-country.service';
import { InsurerStateController } from './insurer-state/insurer-state.controller';
import { InsurerStateService } from './insurer-state/insurer-state.service';
import { InsurerDistrictController } from './insurer-district/insurer-district.controller';
import { InsurerDistrictService } from './insurer-district/insurer-district.service';
import { InsurerBankService } from './InsurerBank/insurer-bank.service';
import { InsurerBankController } from './InsurerBank/insurer-bank.controller';
import { InsurerPincodeController } from './insurer-pincode/insurer-pincode.controller';
import { InsurerPincodeService } from './insurer-pincode/insurer-pincode.service';
import { InsurerCityController } from './insurer-city/insurer-city.controller';
import { InsurerCityService } from './insurer-city/insurer-city.service';
import { InsurerRtoMasterController } from './insurer-rto-master/insurer-rto-master.controller';
import { InsurerRtoMasterService } from './insurer-rto-master/insurer-rto-master.service';
import { InsurerBulkUploadController } from './bulk-upload/bulk-upload.controller';
import { InsurerBulkUploadService } from './bulk-upload/bulk-upload.service';
import { InsMakeController } from './insurer-make/insurer-make.controller';
import { InsMakeService } from './insurer-make/insurer-make.service';
import {  InsVehModelController } from './vehicle-model/vehicle-model.controller';
import { InsVehModelService } from './vehicle-model/vehicle-model.service';
import { InsurerAddonController } from './insurer-addon/insurer-addon.controller';
import { InsurerAddonService } from './insurer-addon/insurer-addon.service';
import { InsurerCoverageController } from './insurer-coverage/insurer-coverage.controller';
import { InsurerCoverageService } from './insurer-coverage/insurer-coverage.service';
import { InsurerDiscountController } from './insurer-discount/insurer-discount.controller';
import { InsurerDiscountService } from './insurer-discount/insurer-discount.service';
import { InsVehBodyTypeController } from './insurerBodyType/ins-body-type.controller';
import { InsVehBodyStyleController } from './InsurerBodyStyle/ins-veh-body-style.controller';
import { InsVehBodyStyleService } from './InsurerBodyStyle/ins-veh-body-style.service';
import { InsVehBodyTypeService } from './insurerBodyType/ins-body-type.service';
import { InsVehBankBranchController } from './InsurerBankBranch/insurer-bank-branch.controller';
import { InsurerBankBranchService } from './InsurerBankBranch/insurer-bank-branch.service';
import { InsurerVariantController } from './insurer-vehicle-variant/insurer-vehicle-variant-controller';
import { InsurerVariantService } from './insurer-vehicle-variant/insurer-vehicle-variant.service';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'MOTOR_INSURANCE',        
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => {
          const host = configService.get<string>('GRPC_MOTOR_INSURANCE_HOST');
          const port = configService.get<string>("GRPC_MOTOR_INSURANCE_PORT");
          const url = `${host}:${port}`;       
          
          const channelOptions = {
            "grpc.keepalive_time_ms": 15000,
            "grpc.keepalive_timeout_ms": 5000,
            "grpc.keepalive_permit_without_calls": 1,
            "grpc.max_connection_idle_ms": 600000,
            "grpc.max_send_message_length": -1,
            "grpc.max_receive_message_length": -1,
          };

          return {
            transport: Transport.GRPC,
            options: {
              package: "motor_ins",
              protoPath: join(process.cwd(), "proto/motor-ins.proto"),
              url,
              channelOptions
            },
          };
        },
      },   
  ]),
  ],
  controllers: [
    InsurerBankController,
     InsurerFinancerController,
     InsuranceKeyValueCatController,
    InsuranceKeyValueStoreController,
    InsurerPreviousInsurerController,
    InsurerCountryController,
    InsurerStateController,
    InsurerDistrictController,
    InsurerPincodeController,
    InsurerCityController,
    InsurerRtoMasterController,
    InsurerBulkUploadController,
    InsMakeController,
    InsVehModelController,
    InsurerAddonController,
    InsurerCoverageController,
    InsurerDiscountController,
    InsVehBodyTypeController,
    InsVehBodyStyleController,
    InsVehBankBranchController,
    InsurerVariantController
  ],
  providers: [
    InsurerBankService,
    InsurerFinancerService, 
    InsuranceKeyValueCatService,
    InsuranceKeyValueStoreService,
    InsurerPreviousInsurerService,
    InsurerCountryService,
    InsurerStateService,
    InsurerDistrictService,
    InsurerPincodeService,
    InsurerCityService,
    InsurerRtoMasterService,
    InsurerBulkUploadService,
    InsMakeService,
    InsVehModelService,
    InsurerAddonService,
    InsurerCoverageService,
    InsurerDiscountService,
     InsVehBodyStyleService,
    InsVehBodyTypeService,
    InsurerBankBranchService,
    InsurerVariantService
  ]
})
export class MotorInsuranceModule {}
