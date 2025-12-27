import { Module } from '@nestjs/common';
import { OrchestrationKeyValueCategoryController } from './orchestration-key-value-category.controller';
import { OrchestrationKeyValueCategoryService } from './orchestration-key-value-category.service';
import { GrpcModule } from '@app/shared';

@Module({
  imports: [GrpcModule],
  controllers: [OrchestrationKeyValueCategoryController],
  providers: [OrchestrationKeyValueCategoryService],
})
export class OrchestrationKeyValueCategoryModule {}
