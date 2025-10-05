import { Module } from '@nestjs/common';
import { InsurerCityService } from './insurer-city.service';
import { InsurerCityController } from './insurer-city.controller';
import { PrismaService } from '../../prisma/prisma.service';

@Module({
  controllers: [InsurerCityController],
  providers: [InsurerCityService,PrismaService],
})
export class InsurerCityModule {}
