import { forwardRef, Module } from '@nestjs/common';
import { GeneralAddonsService } from './general-addons.service';
import { GeneralAddonsController } from './general-addons.controller';
import { MasterManagementModule } from '../master-management.module';

@Module({
   imports: [
      forwardRef(() => MasterManagementModule),
    ],
  controllers: [GeneralAddonsController],
  providers: [GeneralAddonsService],
})
export class GeneralAddonsModule {}
