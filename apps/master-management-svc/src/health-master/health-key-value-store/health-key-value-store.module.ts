import { Module } from '@nestjs/common';
import { AuditModule } from '@app/shared/audit-log/audit.module';
import { HealthKeyValueStoreController } from './health-key-value-store.controller';
import { HealthKeyValueStoreService } from './health-key-value-store.service';

@Module({
  imports:[AuditModule],
  controllers: [HealthKeyValueStoreController],
  providers: [HealthKeyValueStoreService],
})
export class HealthKeyValueStoreModule {}
