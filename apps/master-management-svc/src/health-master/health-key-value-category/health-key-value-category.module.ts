import { Module } from '@nestjs/common';

import { AuditModule } from '@app/shared/audit-log/audit.module';
import { HealthKeyValueCategoryController } from './health-key-value-category.controller';
import { HealthKeyValueCategoryService } from './health-key-value-category.service';

@Module({
  imports:[AuditModule],
  controllers: [HealthKeyValueCategoryController],
  providers: [HealthKeyValueCategoryService],
})
export class HealthKeyValueCategoryModule {}
