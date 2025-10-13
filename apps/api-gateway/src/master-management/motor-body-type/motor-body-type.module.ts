import { forwardRef, Module } from '@nestjs/common';
import { MasterManagementModule } from '../master-management.module';
import { MotorBodyTypeController } from './motor-body-type.controller';
import { MotorBodyTypeService } from './motor-body-type.service';

@Module({
   imports: [
        forwardRef(() => MasterManagementModule), 
      ],
  controllers: [MotorBodyTypeController],
  providers: [MotorBodyTypeService],
})
export class MotorBodyTypeModule {}
