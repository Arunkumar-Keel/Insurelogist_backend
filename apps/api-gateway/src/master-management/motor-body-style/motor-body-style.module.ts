import { forwardRef, Module } from '@nestjs/common';
import { MasterManagementModule } from '../master-management.module';
import { MotorBodyStyleController } from './motor-body-style.controller';
import { MotorBodyStyleService } from './motor-body-style.service';

@Module({
   imports: [
        forwardRef(() => MasterManagementModule), 
      ],
  controllers: [MotorBodyStyleController],
  providers: [MotorBodyStyleService],
})
export class MotorBodyStyleModule {}
