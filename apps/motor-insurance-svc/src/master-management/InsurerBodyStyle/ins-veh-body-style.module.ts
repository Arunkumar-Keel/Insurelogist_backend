import { Module } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { InsVehBodyStyleController } from './ins-veh-body-style.controller';
import { InsurerVehicleBodyStyleService } from './ins-veh-body-style.service';




@Module({
  controllers: [InsVehBodyStyleController],
  providers: [InsurerVehicleBodyStyleService, PrismaService]
})
export class InsVehBodyStyleModule {}
