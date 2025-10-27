import { Module } from '@nestjs/common';
import { GeneralBankBranchService } from './general-bank-branch.service';
import { GeneralBankBranchController } from './general-bank-branch.controller';
import { PrismaService } from '../../prisma/prisma.service';

@Module({
  controllers: [GeneralBankBranchController],
  providers: [GeneralBankBranchService,PrismaService],
})
export class GeneralBankBranchModule {}
