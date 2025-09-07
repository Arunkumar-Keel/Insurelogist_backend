// import { Module } from '@nestjs/common';
// import { AppController } from './api-gateway.controller';
// import { ClientsModule, Transport } from '@nestjs/microservices';
// import { join } from 'path';

// @Module({
//   imports: [
//     ClientsModule.register([
//       {
//         name: 'USER_PACKAGE', 
//         transport: Transport.GRPC,
//         options: {
//           package: 'user', 
//           protoPath: join(__dirname, '../../../proto/user.proto'),
//           url: 'localhost:50051', 
//         },
//       },
//     ]),
//   ],
//   controllers: [AppController],
// })
// export class AppModule {}
import { Module } from '@nestjs/common';
import { GatewayController } from './api-gateway.controller';
import { GatewayService } from './api-gateway.service';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { MasterManagementModule } from './master-management/master-management.module';

@Module({
  imports: [
    ClientsModule.register([
      {
        name: 'USER_SERVICE',
        transport: Transport.GRPC,
        options: {
          package: 'user',
          protoPath: join(__dirname, '../../../proto/user.proto'),
          url: 'user-svc:50052',
        },
      }
      // {
      //   name: 'ORDER_SERVICE',
      //   transport: Transport.GRPC,
      //   options: {
      //     package: 'order',
      //     protoPath: join(__dirname, '../../../proto/order.proto'),
      //     url: 'localhost:50053',
      //   },
      // },
    ]),
    MasterManagementModule,
  ],
  controllers: [GatewayController],
  providers: [GatewayService],
})
export class AppModule {}
