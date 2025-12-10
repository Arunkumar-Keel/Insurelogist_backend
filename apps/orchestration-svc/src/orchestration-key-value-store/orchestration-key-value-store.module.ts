import { Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { OrchestrationKeyValueStoreController } from './orchestration-key-value-store.controller';
import { OrchestrationKeyValueStoreService } from './orchestration-key-value-store.service';

@Module({
  imports:[AuditModule],
  controllers: [OrchestrationKeyValueStoreController],
  providers: [OrchestrationKeyValueStoreService,PrismaService],
})
export class OrchestrationKeyValueStoreModule {}
