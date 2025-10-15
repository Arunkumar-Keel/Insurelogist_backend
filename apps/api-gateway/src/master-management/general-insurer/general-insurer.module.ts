import { forwardRef, Module } from '@nestjs/common';
import { MasterManagementModule } from '../master-management.module';
import { insurerMastserController } from './general-insurer.controller';
import { InsurerMasterService } from './general-insurer.service';


@Module({
   imports: [
      forwardRef(() => MasterManagementModule),
    ],
  controllers: [insurerMastserController],
  providers: [InsurerMasterService],
})
export class generalInsurerMasterModule {}
