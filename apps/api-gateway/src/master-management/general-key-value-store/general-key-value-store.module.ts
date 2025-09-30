import { forwardRef, Module } from '@nestjs/common';
import { GeneralKeyValueStoreService } from './general-key-value-store.service';
import { GeneralKeyValueStoreController } from './general-key-value-store.controller';
import { MasterManagementModule } from '../master-management.module';

@Module({
   imports: [
        forwardRef(() => MasterManagementModule), 
      ],
  controllers: [GeneralKeyValueStoreController],
  providers: [GeneralKeyValueStoreService],
})
export class GeneralKeyValueStoreModule {}
