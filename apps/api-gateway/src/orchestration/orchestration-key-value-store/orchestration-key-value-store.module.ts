import { forwardRef, Module } from '@nestjs/common';
import { OrchestrationKeyValueStoreService } from './orchestration-key-value-store.service';
import { OrchestrationKeyValueStoreController } from './orchestration-key-value-store.controller';
import { OrchestrationModule } from '../orchestration.module';

@Module({
   imports: [
            forwardRef(() => OrchestrationModule), 
          ],
  controllers: [OrchestrationKeyValueStoreController],
  providers: [OrchestrationKeyValueStoreService],
})
export class OrchestrationKeyValueStoreModule {}
