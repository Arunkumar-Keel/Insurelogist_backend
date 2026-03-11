import { IQueueConfig } from '../core/interfaces';
import { Logger } from '@nestjs/common';

export class QueueConfigParser {
  private static readonly logger: Logger = new Logger(QueueConfigParser.name);

  /**
   * Parse queue configuration string
   * Format: queue:<name>,prefetch:<number>,enabled:<true|false>,noAck:<true|false>,durable:<true|false>
   */
  static parseQueueConfig(configString: string): IQueueConfig {
    const parts: string[] = configString.split(',').map((p: string) => p.trim());
    const config: Partial<any> = {
      enabled: true,
      noAck: false,
      durable: true,
      prefetchCount: 10,
    };

    for (const part of parts) {
      const [key, value]: string[] = part.split(':').map((s: string) => s.trim());
      
      switch (key) {
        case 'queue':
          config.queue = value;
          break;
        case 'prefetch':
          config.prefetchCount = this.parseInteger(value, 'prefetchCount');
          break;
        case 'enabled':
          config.enabled = this.parseBoolean(value, 'enabled');
          break;
        case 'noAck':
          config.noAck = this.parseBoolean(value, 'noAck');
          break;
        case 'durable':
          config.durable = this.parseBoolean(value, 'durable');
          break;
        case 'exclusive':
          config.exclusive = this.parseBoolean(value, 'exclusive');
          break;
        case 'autoDelete':
          config.autoDelete = this.parseBoolean(value, 'autoDelete');
          break;
        default:
          this.logger.warn(`Unknown configuration key: ${key}`);
      }
    }

    if (!config.queue) {
      throw new Error('Queue name is required in configuration');
    }

    return config as IQueueConfig;
  }

  /**
   * Parse integer value with validation
   */
  private static parseInteger(value: string, fieldName: string): number {
    const parsed: number = parseInt(value, 10);
    if (isNaN(parsed) || parsed < 0) {
      throw new Error(`Invalid ${fieldName}: ${value}. Must be a positive integer.`);
    }
    return parsed;
  }

  /**
   * Parse boolean value with validation
   */
  private static parseBoolean(value: string, fieldName: string): boolean {
    const lowerValue: string = value.toLowerCase();
    if (lowerValue !== 'true' && lowerValue !== 'false') {
      throw new Error(`Invalid ${fieldName}: ${value}. Must be 'true' or 'false'.`);
    }
    return lowerValue === 'true';
  }

  /**
   * Validate queue configuration
   */
  static validateQueueConfig(config: IQueueConfig): void {
    if (!config.queue || config.queue.trim().length === 0) {
      throw new Error('Queue name cannot be empty');
    }

    if (config.prefetchCount < 1) {
      throw new Error('Prefetch count must be at least 1');
    }

    if (config.prefetchCount > 1000) {
      this.logger.warn(`High prefetch count detected: ${config.prefetchCount}. This may impact performance.`);
    }
  }
}