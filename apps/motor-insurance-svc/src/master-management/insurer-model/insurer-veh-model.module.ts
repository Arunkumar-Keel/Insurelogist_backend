import { Module } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { InsurerModelController } from './insurer-veh-model.controller';
import { InsurerModelService } from './insurer-veh-model.service';

@Module({
  controllers: [InsurerModelController],
  providers: [InsurerModelService,PrismaService],
})
export class InsurerModelModule {}
