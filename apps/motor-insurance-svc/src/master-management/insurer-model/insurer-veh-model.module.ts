import { Module } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { InsurerModelService } from './insurer-veh-model.service';
import { InsurerVehicleModelController } from './insurer-veh-model.controller';

@Module({
  controllers: [InsurerVehicleModelController],
  providers: [InsurerModelService,PrismaService],
})
export class InsurerModelModule {}
