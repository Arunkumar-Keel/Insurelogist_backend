import { forwardRef, Module } from '@nestjs/common';
import { ApiEndpointsService } from './api-endpoints.service';
import { ApiEndpointsController } from './api-endpoints.controller';
import { ApiEngineModule } from '../api-engine.module';

@Module({
   imports: [
            forwardRef(() => ApiEngineModule), 
          ],
  controllers: [ApiEndpointsController],
  providers: [ApiEndpointsService],
})
export class ApiEndpointsModule {}
