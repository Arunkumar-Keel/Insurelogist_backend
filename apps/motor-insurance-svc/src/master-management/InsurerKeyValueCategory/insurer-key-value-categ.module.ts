import { Module } from '@nestjs/common';
import { InsurerKeyValueCategoryService } from './insurer-key-value-categ.service';
import { InsurerKeyValueCategoryController } from './insurer-key-value-categ.controller';
import { PrismaService } from '../../prisma/prisma.service';


@Module({
  controllers: [InsurerKeyValueCategoryService],
  providers: [InsurerKeyValueCategoryController, PrismaService]
})
export class MotorInsurerKeyValueCatModule {}
