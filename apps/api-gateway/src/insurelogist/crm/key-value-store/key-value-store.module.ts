import { Module } from '@nestjs/common';
import { KeyValueStoreService } from './key-value-store.service';
import { KeyValueStoreController } from './key-value-store.controller';
import { GrpcModule } from '@app/shared';

@Module({
  imports: [GrpcModule],
  controllers: [KeyValueStoreController],
  providers: [KeyValueStoreService],
})
export class KeyValueStoreModule {}
