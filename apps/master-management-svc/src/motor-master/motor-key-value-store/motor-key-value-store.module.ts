import { Module } from '@nestjs/common';
import { MotorKeyValueStoreService } from './motor-key-value-store.service';
import { MotorKeyValueStoreController } from './motor-key-value-store.controller';
import { PrismaService } from '../../prisma/prisma.service';

@Module({
  controllers: [MotorKeyValueStoreController],
  providers: [MotorKeyValueStoreService,PrismaService],
})
export class MotorKeyValueStoreModule {}
