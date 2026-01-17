import { Module } from '@nestjs/common';
import { KeyValueStoreService } from './key-value-store.service';
import { KeyValueStoreController } from './key-value-store.controller';
import { GrpcModule } from '@app/shared';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [KeyValueStoreController],
  providers: [KeyValueStoreService],
})
export class KeyValueStoreModule {}
