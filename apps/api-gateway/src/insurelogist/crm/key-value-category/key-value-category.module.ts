import { Module } from '@nestjs/common';
import { KeyValueCategoryService } from './key-value-category.service';
import { KeyValueCategoryController } from './key-value-category.controller';
import { GrpcModule } from '@app/shared';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [KeyValueCategoryController],
  providers: [KeyValueCategoryService],
})
export class KeyValueCategoryModule {}
