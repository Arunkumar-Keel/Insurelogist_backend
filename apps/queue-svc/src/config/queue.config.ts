import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { 
  IRetryConfig, 
  IDeadLetterConfig, 
  ILoggingConfig,
  IRabbitMQConfig,
} from '../core/interfaces';
import { RetryStrategy } from '../core/enums/queue-status.enum';

@Injectable()
export class QueueConfigService {
  constructor(private readonly configService: ConfigService) {}

  getRabbitMQConfig(): IRabbitMQConfig {
    return {
      host: this.configService.get<string>('RMQ_HOST', 'localhost'),
      port: this.configService.get<number>('RMQ_PORT', 5672),
      user: this.configService.get<string>('RMQ_USER', 'guest'),
      password: this.configService.get<string>('RMQ_PASSWORD', 'guest'),
      vhost: this.configService.get<string>('RMQ_VHOST', '/'),
      heartbeat: this.configService.get<number>('RMQ_HEARTBEAT', 60),
      connectionTimeout: this.configService.get<number>('RMQ_CONNECTION_TIMEOUT', 10000),
    };
  }

  getRetryConfig(): IRetryConfig {
    return {
      maxRetries: this.configService.get<number>('QUEUE_MAX_RETRIES', 3),
      retryDelay: this.configService.get<number>('QUEUE_RETRY_DELAY_MS', 5000),
      useExponentialBackoff: this.configService.get<boolean>('QUEUE_EXPONENTIAL_BACKOFF', true),
      maxRetryDelay: this.configService.get<number>('QUEUE_MAX_RETRY_DELAY_MS', 60000),
      retryStrategy: this.configService.get<RetryStrategy>(
        'QUEUE_RETRY_STRATEGY',
        RetryStrategy.EXPONENTIAL,
      ),
      backoffMultiplier: this.configService.get<number>('QUEUE_BACKOFF_MULTIPLIER', 2),
    };
  }

  getDeadLetterConfig(): IDeadLetterConfig {
    return {
      enabled: this.configService.get<boolean>('QUEUE_DLQ_ENABLED', false),
      exchange: this.configService.get<string>('QUEUE_DLQ_EXCHANGE', 'dlx_exchange'),
      routingKey: this.configService.get<string>('QUEUE_DLQ_ROUTING_KEY', 'dead_letter'),
      queueName: this.configService.get<string>('QUEUE_DLQ_NAME', 'dead_letter_queue'),
    };
  }

  getLoggingConfig(): ILoggingConfig {
    return {
      level: this.configService.get<string>('QUEUE_LOG_LEVEL', 'log'),
      logPayload: this.configService.get<boolean>('QUEUE_LOG_PAYLOAD', false),
      logMetadata: this.configService.get<boolean>('QUEUE_LOG_METADATA', true),
      prettyPrint: this.configService.get<boolean>('QUEUE_LOG_PRETTY', false),
    };
  }

  shouldLogMessagePayload(): boolean {
    return this.getLoggingConfig().logPayload;
  }

  shouldLogMetadata(): boolean {
    return this.getLoggingConfig().logMetadata;
  }
}