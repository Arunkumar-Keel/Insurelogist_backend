import { Module } from '@nestjs/common';
import { GeneralFinancerListMasterService } from './general-financer-list-master.service';
import { GeneralFinancerListMasterController } from './general-financer-list-master.controller';
import { PrismaService } from '../../prisma/prisma.service';

@Module({
  controllers: [GeneralFinancerListMasterController],
  providers: [GeneralFinancerListMasterService,PrismaService],
})
export class GeneralFinancerListMasterModule {}
