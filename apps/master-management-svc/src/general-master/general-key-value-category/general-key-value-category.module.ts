import { Module } from '@nestjs/common';
import { GeneralKeyValueCategoryService } from './general-key-value-category.service';
import { GeneralKeyValueCategoryController } from './general-key-value-category.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
  imports:[AuditModule],
  controllers: [GeneralKeyValueCategoryController],
  providers: [GeneralKeyValueCategoryService,PrismaService],
})
export class GeneralKeyValueCategoryModule {}
