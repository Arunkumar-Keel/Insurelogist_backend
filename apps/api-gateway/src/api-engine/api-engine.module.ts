import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { InsurerRegistryModule } from './insurer-registry/insurer-registery.module';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'API_ENGINE',        
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => {
          const host = configService.get<string>('GRPC_MOTOR_API_ENGINE_HOST');
          const port = configService.get<number>('GRPC_MOTOR_API_ENGINE_PORT');
          const url = `${host}:${port}`;                            

          return {
            transport: Transport.GRPC,
            options: {
              package: 'api_engine',
              protoPath: join(process.cwd(), 'proto/api-engine.proto'),
              url,
            },
          };
        },
      },
    ]),
    InsurerRegistryModule
  ],
  exports: [
    ClientsModule,            
  ],
})
export class ApiEngineModule {}
