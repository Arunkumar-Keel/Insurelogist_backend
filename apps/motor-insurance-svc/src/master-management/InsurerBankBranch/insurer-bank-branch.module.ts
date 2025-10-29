import { Module } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { InsurerBankBranchService } from './insurer-bank-branch.service';
import { InsurerBankBranchController } from './insurer-bank-branch.controller';
import { GrpcModule } from '../../../../../libs/grpc/grpc-module';

@Module({
  imports : [GrpcModule],
  controllers: [InsurerBankBranchController],
  providers: [InsurerBankBranchService, PrismaService]
})
export class InsurerBankBranchModule {}
