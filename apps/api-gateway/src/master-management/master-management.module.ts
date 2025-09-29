import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { join } from 'path';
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
import { ConfigService } from '@nestjs/config';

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
      {
        name: 'MOTOR_INSURANCE',        
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => {
          const host = configService.get<string>('GRPC_MOTOR_INSURANCE_HOST');
          const port = configService.get<number>('GRPC_MOTOR_INSURANCE_PORT');
          const url = `${host}:${port}`;                            

          return {
            transport: Transport.GRPC,
            options: {
              package: 'motor_ins',
              protoPath: join(process.cwd(), 'proto/motor_ins.proto'),
              url,
            },
          };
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
