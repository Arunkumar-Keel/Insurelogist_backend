import { Module } from '@nestjs/common';
import { InsurerDiscountService } from './insurer-discount.service';
import { InsurerDiscountController } from './insurer-discount.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { GrpcModule } from '../../../../../libs/grpc/grpc-module';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
  imports : [GrpcModule,AuditModule],
  controllers: [InsurerDiscountController],
  providers: [InsurerDiscountService,PrismaService],
})
export class InsurerDiscountModule {}
