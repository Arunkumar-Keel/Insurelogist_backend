import { Module } from '@nestjs/common';
import { GeneralBankService } from './general-bank.service';
import { GeneralBankController } from './general-bank.controller';
import { PrismaService } from '../../prisma/prisma.service';

@Module({
  controllers: [GeneralBankController],
  providers: [GeneralBankService,PrismaService],
})
export class GeneralBankModule {}
