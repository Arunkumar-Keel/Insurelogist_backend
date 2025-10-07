import { Module } from '@nestjs/common';
import { GeneralDiscountService } from './general-discount.service';
import { GeneralDiscountController } from './general-discount.controller';
import { PrismaService } from '../../prisma/prisma.service';

@Module({
  controllers: [GeneralDiscountController],
  providers: [GeneralDiscountService,PrismaService],
})
export class GeneralDiscountModule {}
