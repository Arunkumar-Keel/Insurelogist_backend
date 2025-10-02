import { Module } from '@nestjs/common';
import { InsurerCountryService } from './insurer-country.service';
import { InsurerCountryController } from './insurer-country.controller';
import { PrismaService } from '../../prisma/prisma.service';

@Module({
  controllers: [InsurerCountryController],
  providers: [InsurerCountryService,PrismaService],
})
export class InsurerCountryModule {}
