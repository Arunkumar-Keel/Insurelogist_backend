import { Module } from '@nestjs/common';
import { InsurerCountryService } from './insurer-country.service';
import { InsurerCountryController } from './insurer-country.controller';

@Module({
  controllers: [InsurerCountryController],
  providers: [InsurerCountryService],
})
export class InsurerCountryModule {}
