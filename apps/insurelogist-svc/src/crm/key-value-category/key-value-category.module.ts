import { Module } from '@nestjs/common';
import { KeyValueCategoryService } from './key-value-category.service';
import { KeyValueCategoryController } from './key-value-category.controller';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
  imports:[AuditModule],
  controllers: [KeyValueCategoryController],
  providers: [KeyValueCategoryService],
})
export class KeyValueCategoryModule {}
