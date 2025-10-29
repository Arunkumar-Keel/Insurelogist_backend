import { Module } from '@nestjs/common';
import { ApiEngineKeyValueCategoryService } from './api-engine-key-value-category.service';
import { ApiEngineKeyValueCategoryController } from './api-engine-key-value-category.controller';
import { PrismaService } from '../prisma-service/prisma.service';

@Module({
  controllers: [ApiEngineKeyValueCategoryController],
  providers: [ApiEngineKeyValueCategoryService,PrismaService],
})
export class ApiEngineKeyValueCategoryModule {}
