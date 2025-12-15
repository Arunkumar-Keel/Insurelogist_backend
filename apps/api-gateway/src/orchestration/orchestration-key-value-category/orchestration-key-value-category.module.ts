import { forwardRef, Module } from '@nestjs/common';
import { OrchestrationKeyValueCategoryController } from './orchestration-key-value-category.controller';
import { OrchestrationKeyValueCategoryService } from './orchestration-key-value-category.service';
import { OrchestrationModule } from '../orchestration.module';

@Module({
   imports: [
          forwardRef(() => OrchestrationModule), 
        ],
  controllers: [OrchestrationKeyValueCategoryController],
  providers: [OrchestrationKeyValueCategoryService],
})
export class OrchestrationKeyValueCategoryModule {}
