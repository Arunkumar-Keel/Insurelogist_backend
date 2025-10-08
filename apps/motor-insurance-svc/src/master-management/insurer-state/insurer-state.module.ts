import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { PrismaService } from '../../prisma/prisma.service';
import { InsurerStateService } from './insurer-state.service';
import { InsurerStateController } from './insurer-state.controller';
import { ConfigService } from '@nestjs/config';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'MASTER_MANAGEMENT_PACKAGE',
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => {
          const host = configService.get<string>('GRPC_MASTER_MANAGEMENT_HOST');
          const port = configService.get<number>('GRPC_MASTER_MANAGEMENT_PORT');
          return {
            transport: Transport.GRPC,
            options: {
              package: 'masters',
              protoPath: join(process.cwd(), 'proto/master.proto'),
              url: `${host}:${port}`,
            },
          };
        },
      },
    ]),
  ],
  controllers: [InsurerStateController],
  providers: [InsurerStateService, PrismaService],
})
export class InsurerStateModule {}
