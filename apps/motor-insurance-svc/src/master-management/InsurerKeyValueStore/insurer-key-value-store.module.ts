import { Module } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { InsuranceKeyValueStoreController } from './insurer-key-value-store.controller';
import { InsuranceKeyValueStoreService } from './insurer-key-value-store.service';
import { GrpcModule } from '../../../../../libs/grpc/grpc-module';


@Module({
          imports: [GrpcModule],
  controllers: [ InsuranceKeyValueStoreController],
  providers: [InsuranceKeyValueStoreService, PrismaService]
})
export class InsuranceKeyValueStoreModule {}
