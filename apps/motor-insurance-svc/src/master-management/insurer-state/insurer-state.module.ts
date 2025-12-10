import { Module } from '@nestjs/common';


import { PrismaService } from '../../prisma/prisma.service';
import { InsurerStateService } from './insurer-state.service';
import { InsurerStateController } from './insurer-state.controller';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { GrpcModule } from '@app/shared/grpc/grpc-module';

@Module({
 imports:[GrpcModule,AuditModule],
  controllers: [InsurerStateController],
  providers: [InsurerStateService, PrismaService],
})
export class InsurerStateModule {}
