import { forwardRef, Module } from '@nestjs/common';
import { ApiRegistryService } from './api-registry.service';
import { ApiRegistryController } from './api-registry.controller';
import { ApiEngineModule } from '../api-engine.module';

@Module({
  imports: [
            forwardRef(() => ApiEngineModule), 
          ],
  controllers: [ApiRegistryController],
  providers: [ApiRegistryService],
})
export class ApiRegistryModule {}
