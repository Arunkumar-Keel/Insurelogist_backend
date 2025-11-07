import { Module } from '@nestjs/common';
import { GeneralKeyValueStoreService } from './general-key-value-store.service';
import { GeneralKeyValueStoreController } from './general-key-value-store.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
  imports:[AuditModule],
  controllers: [GeneralKeyValueStoreController],
  providers: [GeneralKeyValueStoreService,PrismaService],
})
export class GeneralKeyValueStoreModule {}
