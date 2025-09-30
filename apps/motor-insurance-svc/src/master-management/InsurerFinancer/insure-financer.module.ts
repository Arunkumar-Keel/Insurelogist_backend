import { Module } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { InsurerFinancerController } from './insurer-financer.controller';
import { InsurerFinancerService } from './insurer-financer.service';


@Module({
  controllers: [InsurerFinancerController],
  providers: [InsurerFinancerService, PrismaService]
})
export class InsurerFinancerModule {}
