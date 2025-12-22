import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { ConfigService } from '@nestjs/config';
import { KeyValueCategoryModule } from './crm/key-value-category/key-value-category.module';
import { KeyValueStoreModule } from './crm/key-value-store/key-value-store.module';
import { LeadModule } from './crm/lead/lead.module';
import { GRPC_CHANNEL_OPTIONS } from "@app/shared";
import { VerificationModule } from './verification/verification.module';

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

          return {
            transport: Transport.GRPC,
            options: {
              package: "insurelogist",
              protoPath: join(process.cwd(), "proto/insurelogist.proto"),
              url,
              channelOptions: GRPC_CHANNEL_OPTIONS
            },
          };
        },
      },
    ]),
   KeyValueCategoryModule,
   KeyValueStoreModule,
   LeadModule,
   VerificationModule
  ],
  exports: [
    ClientsModule,            
  ],
})
export class InsurelogistModule {}
