import { Module } from '@nestjs/common';
import { GeneralKeyValueCategoryService } from './general-key-value-category.service';
import { GeneralKeyValueCategoryController } from './general-key-value-category.controller';
import { PrismaService } from '../../prisma/prisma.service';

@Module({
  controllers: [GeneralKeyValueCategoryController],
  providers: [GeneralKeyValueCategoryService,PrismaService],
})
export class GeneralKeyValueCategoryModule {}
