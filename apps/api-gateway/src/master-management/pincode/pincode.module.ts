import { forwardRef, Module } from '@nestjs/common';
import { PincodeService } from './pincode.service';
import { PincodeController } from './pincode.controller';
import { MasterManagementModule } from '../master-management.module';

@Module({
   imports: [
      forwardRef(() => MasterManagementModule),
    ],
  controllers: [PincodeController],
  providers: [PincodeService],
})
export class PincodeModule {}
