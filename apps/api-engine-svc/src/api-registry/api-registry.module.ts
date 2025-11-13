import { Module } from '@nestjs/common';
import { ApiRegistryService } from './api-registry.service';
import { ApiRegistryController } from './api-registry.controller';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { PrismaService } from '../prisma-service/prisma.service';
import { GrpcModule } from '../../../../libs/grpc/grpc-module';

@Module({
    imports:[AuditModule,GrpcModule],
  controllers: [ApiRegistryController],
  providers: [ApiRegistryService,PrismaService],
})
export class ApiRegistryModule {}
