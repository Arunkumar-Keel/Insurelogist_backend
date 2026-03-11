import { Module } from '@nestjs/common';
import { OrchestrationKeyValueStoreService } from './orchestration-key-value-store.service';
import { OrchestrationKeyValueStoreController } from './orchestration-key-value-store.controller';
import { GrpcModule } from '@app/shared';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [OrchestrationKeyValueStoreController],
  providers: [OrchestrationKeyValueStoreService],
})
export class OrchestrationKeyValueStoreModule {}
