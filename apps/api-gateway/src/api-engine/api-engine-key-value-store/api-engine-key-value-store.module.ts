import { Module } from '@nestjs/common';
import { ApiEngineKeyValueStoreService } from './api-engine-key-value-store.service';
import { ApiEngineKeyValueStoreController } from './api-engine-key-value-store.controller';
import { GrpcModule } from '@app/shared';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [ApiEngineKeyValueStoreController],
  providers: [ApiEngineKeyValueStoreService],
})
export class ApiEngineKeyValueStoreModule {}
