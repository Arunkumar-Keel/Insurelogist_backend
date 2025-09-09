import { Module } from '@nestjs/common';
import { MotorMasterController } from './motor-master.controller';
import { MotorMasterService } from './motor-master.service';

@Module({
  controllers: [MotorMasterController],
  providers: [MotorMasterService]
})
export class MotorMasterModule {}
