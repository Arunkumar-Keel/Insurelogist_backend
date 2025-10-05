import { Module } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { InsVehBodytypeController } from './Ins-veh-body-type.controller';
import { InsurerVehicleBodyTypeService } from './Ins-veh-body-type.service';



@Module({
  controllers: [InsVehBodytypeController],
  providers: [InsurerVehicleBodyTypeService, PrismaService]
})
export class InsVehBodyTypeModule {}
