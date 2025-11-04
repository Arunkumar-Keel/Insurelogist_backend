import { Module } from '@nestjs/common';
import { InsurerDiscountService } from './insurer-discount.service';
import { InsurerDiscountController } from './insurer-discount.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { GrpcModule } from '../../../../../libs/grpc/grpc-module';

@Module({
  imports : [GrpcModule],
  controllers: [InsurerDiscountController],
  providers: [InsurerDiscountService,PrismaService],
})
export class InsurerDiscountModule {}
