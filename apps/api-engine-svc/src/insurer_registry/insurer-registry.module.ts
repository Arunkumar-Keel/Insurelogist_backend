import { Module } from '@nestjs/common';
import { InsurerRegistryController } from './insurer-registry.controller';
import { InsurerRegistryService } from './insurer-registry.service';
import { PrismaService } from '../prisma-service/prisma.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { GrpcModule } from '@app/shared/grpc/grpc-module';

@Module({
    imports: [GrpcModule, AuditModule],
  controllers: [InsurerRegistryController],
  providers: [InsurerRegistryService,PrismaService],
})
export class InsurerRegistryModule {}
