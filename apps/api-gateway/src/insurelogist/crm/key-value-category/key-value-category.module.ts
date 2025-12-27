import { Module } from '@nestjs/common';
import { KeyValueCategoryService } from './key-value-category.service';
import { KeyValueCategoryController } from './key-value-category.controller';
import { GrpcModule } from '@app/shared';

@Module({
  imports: [GrpcModule],
  controllers: [KeyValueCategoryController],
  providers: [KeyValueCategoryService],
})
export class KeyValueCategoryModule {}
