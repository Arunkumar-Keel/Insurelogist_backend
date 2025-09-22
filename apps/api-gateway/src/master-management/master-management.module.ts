import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { cwd } from 'process';
import { MasterManagementController } from './master-management.controller';
import { MasterManagementService } from './master-management.service';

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
          url: 'master-management-svc:50052',
        //  url: 'localhost:50052',

          
        },
      }      
    ]),
  ],
  controllers: [MasterManagementController],
  providers: [MasterManagementService]
})
export class MasterManagementModule {}
