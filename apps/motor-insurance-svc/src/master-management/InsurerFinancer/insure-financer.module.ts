import { Module } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { InsurerFinancerController } from './insurer-financer.controller';
import { InsurerFinancerService } from './insurer-financer.service';
import { GrpcModule } from '../../../../../libs/grpc/grpc-module';
import { AuditModule } from '@app/shared/audit-log/audit.module';


@Module({
  imports : [GrpcModule,AuditModule],
  controllers: [InsurerFinancerController],
  providers: [InsurerFinancerService, PrismaService]
})
export class InsurerFinancerModule {}
