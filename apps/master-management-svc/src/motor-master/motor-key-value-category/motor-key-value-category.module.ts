import { Module } from '@nestjs/common';
import { MotorKeyValueCategoryService } from './motor-key-value-category.service';
import { MotorKeyValueCategoryController } from './motor-key-value-category.controller';
import { PrismaService } from '../../prisma/prisma.service';

@Module({
  controllers: [MotorKeyValueCategoryController],
  providers: [MotorKeyValueCategoryService,PrismaService],
})
export class MotorKeyValueCategoryModule {}
