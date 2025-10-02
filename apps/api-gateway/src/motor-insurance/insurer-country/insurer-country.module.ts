import { forwardRef, Module } from '@nestjs/common';
import { InsurerCountryService } from './insurer-country.service';
import { InsurerCountryController } from './insurer-country.controller';
import { MasterManagementModule } from '../../master-management/master-management.module';

@Module({
    imports: [
        forwardRef(() => MasterManagementModule),
      ],
  controllers: [InsurerCountryController],
  providers: [InsurerCountryService],
})
export class InsurerCountryModule {}
