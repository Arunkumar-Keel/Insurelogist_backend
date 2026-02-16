import { RetryStrategy } from "../enums/queue-status.enum";

export interface IRabbitMQConfig {
  readonly host: string;
  readonly port: number;
  readonly user: string;
  readonly password: string;
  readonly vhost?: string;
  readonly heartbeat?: number;
  readonly connectionTimeout?: number;
}

export interface IQueueConfig {
  readonly queue: string;
  readonly prefetchCount: number;
  readonly enabled: boolean;
  readonly noAck: boolean;
  readonly durable: boolean;
  readonly exclusive?: boolean;
  readonly autoDelete?: boolean;
  readonly arguments?: Record<string, any>;
}

export interface IRetryConfig {
  readonly maxRetries: number;
  readonly retryDelay: number;
  readonly useExponentialBackoff: boolean;
  readonly maxRetryDelay: number;
  readonly retryStrategy: RetryStrategy;
  readonly backoffMultiplier: number;
}

export interface IDeadLetterConfig {
  readonly enabled: boolean;
  readonly exchange?: string;
  readonly routingKey?: string;
  readonly queueName?: string;
}

export interface ILoggingConfig {
  readonly level: string;
  readonly logPayload: boolean;
  readonly logMetadata: boolean;
  readonly prettyPrint: boolean;
}