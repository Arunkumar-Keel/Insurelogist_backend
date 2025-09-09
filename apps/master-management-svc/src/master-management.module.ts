import { Module } from '@nestjs/common';
import { MotorMasterModule } from './motor-master/motor-master.module';

@Module({
  imports: [MotorMasterModule],
})
export class MasterManagementModule {}
