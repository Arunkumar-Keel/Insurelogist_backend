import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { join } from 'path';
import {  ConfigService } from '@nestjs/config';
import { TransformModule } from './transform/transform.module';

@Module({
  imports: [
   
    ClientsModule.registerAsync([
      {
        name: 'ORCHESTRATION_SVC',
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => {
          const host = configService.get<string>('GRPC_ORCHESTRATION_SVC_HOST');
          const port = configService.get<number>('GRPC_ORCHESTRATION_SVC_PORT');
          const url = `${host}:${port}`;

          return {
            transport: Transport.GRPC,
            options: {
              package: 'orchestration_svc',
              protoPath: join(process.cwd(), 'proto/orchestration.proto'),
              url,
            },
          };
        },
      },
    ]),

    TransformModule,
  ],
   exports: [
    ClientsModule,            
  ],
})
export class OrchestrationModule {}
