import { Module } from '@nestjs/common';
import { ApiEngineKeyValueStoreService } from './api-engine-key-value-store.service';
import { ApiEngineKeyValueStoreController } from './api-engine-key-value-store.controller';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
  imports:[AuditModule],
  controllers: [ApiEngineKeyValueStoreController],
  providers: [ApiEngineKeyValueStoreService],
})
export class ApiEngineKeyValueStoreModule {}
