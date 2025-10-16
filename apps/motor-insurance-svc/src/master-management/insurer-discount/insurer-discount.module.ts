import { Module } from '@nestjs/common';
import { InsurerDiscountService } from './insurer-discount.service';
import { InsurerDiscountController } from './insurer-discount.controller';
import { PrismaService } from '../../prisma/prisma.service';

@Module({
  controllers: [InsurerDiscountController],
  providers: [InsurerDiscountService,PrismaService],
})
export class InsurerDiscountModule {}
