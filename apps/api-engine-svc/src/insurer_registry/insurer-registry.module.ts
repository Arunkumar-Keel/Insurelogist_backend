import { Module } from '@nestjs/common';
import { InsurerRegistryController } from './insurer-registry.controller';
import { InsurerRegistryService } from './insurer-registry.service';
import { PrismaService } from '../prisma-service/prisma.service';
import { GrpcModule } from '../../../../libs/grpc/grpc-module';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
    imports: [GrpcModule, AuditModule],
  controllers: [InsurerRegistryController],
  providers: [InsurerRegistryService,PrismaService],
})
export class InsurerRegistryModule {}
