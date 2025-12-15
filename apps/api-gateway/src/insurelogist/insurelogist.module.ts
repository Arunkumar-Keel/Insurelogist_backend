import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { ConfigService } from '@nestjs/config';
import { KeyValueCategoryModule } from './crm/key-value-category/key-value-category.module';
import { KeyValueStoreModule } from './crm/key-value-store/key-value-store.module';
import { LeadModule } from './crm/lead/lead.module';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'INSURELOGIST',        
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => {
          const host = configService.get<string>('GRPC_INSURELOGIST_HOST');
          const port = configService.get<string>("GRPC_INSURELOGIST_PORT");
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
              package: "insurelogist",
              protoPath: join(process.cwd(), "proto/insurelogist.proto"),
              url,
              channelOptions
            },
          };
        },
      },
    ]),
   KeyValueCategoryModule,
   KeyValueStoreModule,
   LeadModule
  ],
  exports: [
    ClientsModule,            
  ],
})
export class InsurelogistModule {}
