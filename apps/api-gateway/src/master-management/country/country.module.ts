import { forwardRef, Module } from '@nestjs/common';
import { CountryService } from './country.service';
import { CountryController } from './country.controller';
import { MasterManagementModule } from '../master-management.module';

@Module({
imports: [
    forwardRef (() => MasterManagementModule), 
  ],  controllers: [CountryController],
  providers: [CountryService],
})
export class CountryModule {}
