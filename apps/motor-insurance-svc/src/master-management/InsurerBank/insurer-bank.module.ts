import { Module } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { InsurerBankService } from './insurer-bank.service';
import { InsurerBankController } from './insurer-bank.controller';
import { GrpcModule } from '../../../../../libs/grpc/grpc-module';

@Module({
  imports:[GrpcModule],
  controllers: [InsurerBankController],
  providers: [InsurerBankService, PrismaService]
})
export class InsurerBankModule {}
