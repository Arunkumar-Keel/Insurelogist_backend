import { forwardRef, Module } from '@nestjs/common';
import { StateService } from './state.service';
import { StateController } from './state.controller';
import { MasterManagementModule } from '../master-management.module';

@Module({
   imports: [
    forwardRef(() => MasterManagementModule), 
  ],
  controllers: [StateController],
  providers: [StateService],
})
export class StateModule {}
