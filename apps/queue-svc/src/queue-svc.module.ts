import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DiscoveryModule } from '@nestjs/core';

// Core services
import { QueueRegistryService } from './core/services/queue-registry.service';
import { QueueConsumerService } from './core/services/queue-consumer.service';
import { RetryStrategyService } from './core/services/retry-strategy.service';

import { QueueConfigService } from './config/queue.config';
import { retryStrategyProvider } from './providers/retry-strategy.provider';
import { HandlersModule } from './handlers/handlers.module';
import { GrpcValidationModule } from '@app/shared';
import { AppConfigModule } from '@app/config';


@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
      cache: true,
    }),
    HandlersModule,
    DiscoveryModule,
    GrpcValidationModule,
    AppConfigModule
  ],
  controllers: [
    QueueConsumerService,
  ],
  providers: [
    QueueConfigService,
    QueueRegistryService,
    retryStrategyProvider,
  ],
  exports: [
    QueueConfigService,
    RetryStrategyService,
  ],
})
export class QueueServiceModule {}