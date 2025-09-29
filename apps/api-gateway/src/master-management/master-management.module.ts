import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { cwd } from 'process';
import { MasterManagementController } from './master-management.controller';
import { MasterManagementService } from './master-management.service';
import { InsurerFinancerController } from '../motor-insurance/insurerFinancer/insurer-financer.controller';
import { InsurerFinancerService } from '../motor-insurance/insurerFinancer/insurer-financer.service';
import { InsuranceKeyValueCatController } from '../motor-insurance/insurerKeyValueCategory/insur-key-value-cat.controller';
import { InsuranceKeyValueCatService } from '../motor-insurance/insurerKeyValueCategory/insur-key-value-cat.service';
import { InsuranceKeyValueStoreController } from '../motor-insurance/insurerkeyValueStore/insur-key-value-store.controller';
import { InsuranceKeyValueStoreService } from '../motor-insurance/insurerkeyValueStore/insur-key-value-store.service';
import { InsurerPreviousInsurerController } from '../motor-insurance/prevInsurerMaster/prev-insurer-master.controller';
import { InsurerPreviousInsurerService } from '../motor-insurance/prevInsurerMaster/prev-insurer-master.service';

@Module({
  imports: [
    ClientsModule.register([
      {
        name: 'MASTER_MANAGEMENT',
        transport: Transport.GRPC,
        options: {
          package: 'masters',
          // protoPath: join(__dirname, '../../../../proto/master.proto'),
          protoPath: join(cwd(), 'proto/master.proto'),
          // url: 'master-management-svc:50052',
          url: 'localhost:50052',          
        },
      },
       // Second service: Motor Insurance
      {
        name: 'MOTOR_INSURANCE',
        transport: Transport.GRPC,
        options: {
          package: 'motor_ins',
          protoPath: join(cwd(), 'proto/motor_ins.proto'),
          url: 'localhost:50053',
        },
      },      
    ]),
  ],
  controllers: [
    MasterManagementController,
     InsurerFinancerController,
     InsuranceKeyValueCatController,
    InsuranceKeyValueStoreController,
    InsurerPreviousInsurerController
  ],
  providers: [
    MasterManagementService, 
    InsurerFinancerService, 
    InsuranceKeyValueCatService,
    InsuranceKeyValueStoreService,
    InsurerPreviousInsurerService
  ]
})
export class MasterManagementModule {}
