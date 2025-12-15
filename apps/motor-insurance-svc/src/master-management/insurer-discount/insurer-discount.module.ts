import { Module } from '@nestjs/common';
import { InsurerDiscountService } from './insurer-discount.service';
import { InsurerDiscountController } from './insurer-discount.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { GrpcModule } from '@app/shared/grpc/grpc-module';

@Module({
  imports : [GrpcModule,AuditModule],
  controllers: [InsurerDiscountController],
  providers: [InsurerDiscountService,PrismaService],
})
export class InsurerDiscountModule {}
