import { forwardRef, Module } from '@nestjs/common';
import { ApiOperationService } from './api-operation.service';
import { ApiOperationController } from './api-operation.controller';
import { ApiEngineModule } from '../api-engine.module';

@Module({
  imports: [
              forwardRef(() => ApiEngineModule), 
            ],
  controllers: [ApiOperationController],
  providers: [ApiOperationService],
})
export class ApiOperationModule {}
