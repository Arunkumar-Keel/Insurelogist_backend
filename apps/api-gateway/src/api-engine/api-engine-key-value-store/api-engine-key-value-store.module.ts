import { forwardRef, Module } from '@nestjs/common';
import { ApiEngineKeyValueStoreService } from './api-engine-key-value-store.service';
import { ApiEngineKeyValueStoreController } from './api-engine-key-value-store.controller';
import { ApiEngineModule } from '../api-engine.module';

@Module({
   imports: [
            forwardRef(() => ApiEngineModule), 
          ],
  controllers: [ApiEngineKeyValueStoreController],
  providers: [ApiEngineKeyValueStoreService],
})
export class ApiEngineKeyValueStoreModule {}
