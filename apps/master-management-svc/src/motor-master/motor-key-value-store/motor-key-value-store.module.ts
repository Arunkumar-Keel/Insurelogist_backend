import { Module } from '@nestjs/common';
import { MotorKeyValueStoreService } from './motor-key-value-store.service';
import { MotorKeyValueStoreController } from './motor-key-value-store.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditModule } from '@app/shared/audit-log/audit.module';

@Module({
  imports:[AuditModule],
  controllers: [MotorKeyValueStoreController],
  providers: [MotorKeyValueStoreService,PrismaService],
})
export class MotorKeyValueStoreModule {}
