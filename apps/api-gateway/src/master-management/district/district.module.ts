import { Module, forwardRef } from '@nestjs/common';
import { DistrictController } from './district.controller';
import { DistrictService } from './district.service';
import { MasterManagementModule } from '../master-management.module';

@Module({
  imports: [
    forwardRef(() => MasterManagementModule),
  ],
  controllers: [DistrictController],
  providers: [DistrictService],
  exports: [DistrictService],
})
export class DistrictModule {}
