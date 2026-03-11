import { Module } from '@nestjs/common';
import { KeyValueStoreService } from './key-value-store.service';
import { KeyValueStoreController } from './key-value-store.controller';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
    imports:[AuditModule],
  controllers: [KeyValueStoreController],
  providers: [KeyValueStoreService],
})
export class KeyValueStoreModule {}
