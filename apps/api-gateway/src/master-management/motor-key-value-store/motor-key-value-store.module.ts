import { forwardRef, Module } from '@nestjs/common';
import { MotorKeyValueStoreService } from './motor-key-value-store.service';
import { MotorKeyValueStoreController } from './motor-key-value-store.controller';
import { MasterManagementModule } from '../master-management.module';

@Module({
   imports: [
            forwardRef(() => MasterManagementModule), 
          ],
  controllers: [MotorKeyValueStoreController],
  providers: [MotorKeyValueStoreService],
})
export class MotorKeyValueStoreModule {}
