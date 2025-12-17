import { Module } from '@nestjs/common';
import { InsurerValidationService } from './validation.service';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { ConfigService } from '@nestjs/config';
import { GRPC_CHANNEL_OPTIONS } from "@app/shared";
@Module({
    
 imports: [
    ClientsModule.registerAsync([
      {
        name: 'MASTER_MANAGEMENT_PACKAGE',
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => {
          const host = configService.get<string>('GRPC_MASTER_MANAGEMENT_HOST');
          const port = configService.get<string>('GRPC_MASTER_MANAGEMENT_PORT');

          return {
            transport: Transport.GRPC,
            options: {
              package: 'masters',
              protoPath: join(process.cwd(), 'proto/master.proto'),
              url: `${host}:${port}`,
              channelOptions: GRPC_CHANNEL_OPTIONS
            },
          };
        },
      },
    ]),
  ],
  providers: [InsurerValidationService],
  exports: [InsurerValidationService],
})
export class ValidationModule {}
