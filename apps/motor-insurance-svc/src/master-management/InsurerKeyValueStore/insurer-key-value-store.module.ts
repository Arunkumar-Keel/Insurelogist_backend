import { Module } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { InsuranceKeyValueStoreController } from './insurer-key-value-store.controller';
import { InsuranceKeyValueStoreService } from './insurer-key-value-store.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { GrpcModule } from '@app/shared/grpc/grpc-module';


@Module({
  imports: [GrpcModule,AuditModule],
  controllers: [ InsuranceKeyValueStoreController],
  providers: [InsuranceKeyValueStoreService, PrismaService]
})
export class InsuranceKeyValueStoreModule {}
