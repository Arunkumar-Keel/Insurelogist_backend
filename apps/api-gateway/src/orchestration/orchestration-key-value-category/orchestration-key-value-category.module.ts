import { Module } from '@nestjs/common';
import { OrchestrationKeyValueCategoryController } from './orchestration-key-value-category.controller';
import { OrchestrationKeyValueCategoryService } from './orchestration-key-value-category.service';
import { GrpcModule } from '@app/shared';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [OrchestrationKeyValueCategoryController],
  providers: [OrchestrationKeyValueCategoryService],
})
export class OrchestrationKeyValueCategoryModule {}
