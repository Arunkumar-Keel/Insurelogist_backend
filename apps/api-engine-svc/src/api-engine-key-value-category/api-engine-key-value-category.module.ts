import { Module } from '@nestjs/common';
import { ApiEngineKeyValueCategoryService } from './api-engine-key-value-category.service';
import { ApiEngineKeyValueCategoryController } from './api-engine-key-value-category.controller';
import { PrismaService } from '../prisma-service/prisma.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
  imports:[AuditModule],
  controllers: [ApiEngineKeyValueCategoryController],
  providers: [ApiEngineKeyValueCategoryService,PrismaService],
})
export class ApiEngineKeyValueCategoryModule {}
