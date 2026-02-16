import { Provider } from '@nestjs/common';
import { RetryStrategyService } from '../core/services/retry-strategy.service';
import { QueueConfigService } from '../config/queue.config';
import { IRetryConfig } from '../core/interfaces';

export const retryStrategyProvider: Provider = {
  provide: RetryStrategyService,
  useFactory: (queueConfigService: QueueConfigService): RetryStrategyService => {
    const retryConfig: IRetryConfig = queueConfigService.getRetryConfig();
    return new RetryStrategyService(retryConfig);
  },
  inject: [QueueConfigService],
};