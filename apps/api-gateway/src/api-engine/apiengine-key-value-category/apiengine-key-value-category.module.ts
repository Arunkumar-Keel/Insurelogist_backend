import { forwardRef, Module } from '@nestjs/common';
import { ApiengineKeyValueCategoryService } from './apiengine-key-value-category.service';
import { ApiengineKeyValueCategoryController } from './apiengine-key-value-category.controller';
import { ApiEngineModule } from '../api-engine.module';

@Module({
   imports: [
          forwardRef(() => ApiEngineModule), 
        ],
  controllers: [ApiengineKeyValueCategoryController],
  providers: [ApiengineKeyValueCategoryService],
})
export class ApiengineKeyValueCategoryModule {}
