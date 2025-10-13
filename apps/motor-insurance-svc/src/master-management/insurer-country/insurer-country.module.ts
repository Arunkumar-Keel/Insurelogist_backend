import { Module } from '@nestjs/common';
import { InsurerCountryService } from './insurer-country.service';
import { InsurerCountryController } from './insurer-country.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { ValidationModule } from '@app/shared/validation';

@Module({
  imports:[ValidationModule],
  controllers: [InsurerCountryController],
  providers: [InsurerCountryService,PrismaService],
})
export class InsurerCountryModule {}
