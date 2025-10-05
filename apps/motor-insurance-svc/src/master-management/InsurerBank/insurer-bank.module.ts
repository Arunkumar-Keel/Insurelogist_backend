import { Module } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { InsurerBankService } from './insurer-bank.service';
import { InsurerBankController } from './insurer-bank.controller';



@Module({
  controllers: [InsurerBankController],
  providers: [InsurerBankService, PrismaService]
})
export class InsurerBankModule {}
