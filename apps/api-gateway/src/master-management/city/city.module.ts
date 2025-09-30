import { forwardRef, Module } from '@nestjs/common';
import { CityService } from './city.service';
import { CityController } from './city.controller';
import { MasterManagementModule } from '../master-management.module';

@Module({
  imports: [
      forwardRef (() => MasterManagementModule), 
    ],
  controllers: [CityController],
  providers: [CityService],
})
export class CityModule {}
