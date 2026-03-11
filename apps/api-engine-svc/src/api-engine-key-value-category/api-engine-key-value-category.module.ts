import { Module } from '@nestjs/common';
import { ApiEngineKeyValueCategoryService } from './api-engine-key-value-category.service';
import { ApiEngineKeyValueCategoryController } from './api-engine-key-value-category.controller';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
  imports:[AuditModule],
  controllers: [ApiEngineKeyValueCategoryController],
  providers: [ApiEngineKeyValueCategoryService],
})
export class ApiEngineKeyValueCategoryModule {}
