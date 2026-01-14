import { Module } from '@nestjs/common';
import { ApiengineKeyValueCategoryService } from './apiengine-key-value-category.service';
import { ApiengineKeyValueCategoryController } from './apiengine-key-value-category.controller';
import { GrpcModule } from '@app/shared';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [ApiengineKeyValueCategoryController],
  providers: [ApiengineKeyValueCategoryService],
})
export class ApiengineKeyValueCategoryModule {}
