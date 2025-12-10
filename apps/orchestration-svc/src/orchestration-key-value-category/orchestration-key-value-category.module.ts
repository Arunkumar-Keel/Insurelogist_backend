import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { OrchestrationeKeyValueCategoryController } from './orchestration-key-value-category.controller';
import { OrchestrationKeyValueCategoryService } from './orchestration-key-value-category.service';

@Module({
  imports:[AuditModule],
  controllers: [OrchestrationeKeyValueCategoryController],
  providers: [OrchestrationKeyValueCategoryService,PrismaService],
})
export class OrchestrationKeyValueCategoryModule {}
