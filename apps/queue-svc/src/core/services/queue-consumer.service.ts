import { Controller, Logger } from '@nestjs/common';
import { Ctx, EventPattern, Payload, RmqContext } from '@nestjs/microservices';
import { Channel, Message } from 'amqplib';
import { QueueRegistryService } from './queue-registry.service';
import { RetryStrategyService } from './retry-strategy.service';
import { 
  IQueueMessage, 
  IQueueMessageMetadata, 
  IHandlerResult,
  IHandlerMetrics,
  IHandlerError,
  IQueueHandler,
} from '../interfaces';
import { 
  HandlerNotFoundException, 
  InvalidMessageException,
} from '../../exceptions';
import { QueueConfigService } from '../../config/queue.config';

@Controller()
export class QueueConsumerService {
  private readonly logger: Logger = new Logger(QueueConsumerService.name);

  constructor(
    private readonly queueRegistry: QueueRegistryService,
    private readonly retryStrategy: RetryStrategyService,
    private readonly queueConfig: QueueConfigService,
  ) {}

  /**
   * Generic event pattern handler using wildcard
   */
  @EventPattern('*')
  async handleMessage(
    @Payload() data: any,
    @Ctx() context: RmqContext,
  ): Promise<void> {
    const pattern: string = context.getPattern();
    await this.processMessage(pattern, data, context);
  }

  /**
   * Generic message processor that routes to appropriate handlers
   */
  private async processMessage(
    pattern: string,
    data: any,
    context: RmqContext,
  ): Promise<void> {
    const channel: Channel = context.getChannelRef();
    const originalMsg: Message = context.getMessage();
    
    const message: IQueueMessage = this.createQueueMessage(data, originalMsg);
    const startTime: number = Date.now();
    const shouldLogPayload: boolean = this.queueConfig.shouldLogMessagePayload();

    this.logger.log(
      `📨 Message received [${pattern}] ` +
      `ID: ${message.metadata.messageId} ` +
      `Retry: ${message.metadata.retryCount}` +
      (shouldLogPayload ? ` | Data: ${JSON.stringify(data)}` : '')
    );

    try {
      // Get handler for this pattern
      const handler: IQueueHandler | undefined = this.queueRegistry.getHandler(pattern);

      if (!handler) {
        throw new HandlerNotFoundException(
          pattern,
          this.queueRegistry.getAllPatterns(),
        );
      }

      // Validate message if handler provides validation
      if (handler.validate) {
        const isValid: boolean = await handler.validate(message);
        if (!isValid) {
          this.logger.warn(`⚠️  Validation failed [${pattern}]`);
          channel.ack(originalMsg);
          return;
        }
      }

      // Before handler hook
      if (handler.beforeHandle) {
        await handler.beforeHandle(message);
      }

      // Execute handler
      const result: IHandlerResult = await handler.handle(message, context);

      // After handler hook
      if (handler.afterHandle) {
        await handler.afterHandle(result, message);
      }

      const duration: number = Date.now() - startTime;

      // Collect metrics
      await this.collectMetrics(handler, pattern, startTime, duration, result, message);

      if (result.success) {
        this.logger.log(`✅ Success [${pattern}] (${duration}ms)`);
        channel.ack(originalMsg);
      } else {
        this.logger.error(
          `❌ Handler failed [${pattern}] (${duration}ms)`,
          result.error
        );
        
        await this.handleFailure(result, message, originalMsg, channel, handler);
      }
    } catch (error) {
      const duration: number = Date.now() - startTime;
      await this.handleUnexpectedError(error, pattern, message, originalMsg, channel, duration);
    }
  }

  /**
   * Create queue message from raw data and RabbitMQ message
   */
  private createQueueMessage(data: any, originalMsg: Message): IQueueMessage {
    const metadata: IQueueMessageMetadata = {
      messageId: originalMsg.properties.messageId || this.generateMessageId(),
      timestamp: new Date(originalMsg.properties.timestamp || Date.now()),
      retryCount: originalMsg.properties.headers?.['x-retry-count'] || 0,
      correlationId: originalMsg.properties.correlationId,
      source: originalMsg.properties.headers?.['x-source'],
      traceId: originalMsg.properties.headers?.['x-trace-id'],
      spanId: originalMsg.properties.headers?.['x-span-id'],
      parentSpanId: originalMsg.properties.headers?.['x-parent-span-id'],
      userId: originalMsg.properties.userId,
      priority: originalMsg.properties.priority,
    };

    return {
      data,
      metadata,
    };
  }

  /**
   * Handle failed message processing
   */
  private async handleFailure(
    result: IHandlerResult,
    message: IQueueMessage,
    originalMsg: Message,
    channel: Channel,
    handler: IQueueHandler,
  ): Promise<void> {
    const currentRetry: number = message.metadata.retryCount || 0;
    const shouldRetry: boolean = this.retryStrategy.shouldRetry(
      currentRetry,
      result.error ? new Error(result.error.message) : undefined,
    ) && result.shouldRetry !== false;
    
    if (shouldRetry) {
      const nextRetry: number = currentRetry + 1;
      const retryDelay: number = this.retryStrategy.calculateRetryDelay(currentRetry);
      
      this.logger.warn(
        `🔄 Requeuing message [retry ${nextRetry}/${this.queueConfig.getRetryConfig().maxRetries}] ` +
        `Delay: ${retryDelay}ms`
      );
      
      // Update retry count in message headers
      if (!originalMsg.properties.headers) {
        originalMsg.properties.headers = {};
      }
      originalMsg.properties.headers['x-retry-count'] = nextRetry;
      originalMsg.properties.headers['x-last-error'] = result.error?.message;
      originalMsg.properties.headers['x-retry-timestamp'] = new Date().toISOString();
      
      // Nack and requeue
      channel.nack(originalMsg, false, true);
    } else {
      this.logger.error(
        `🚫 Max retries reached [${currentRetry}/${this.queueConfig.getRetryConfig().maxRetries}]. ` +
        `Message discarded.`
      );
      
      // Acknowledge to remove from queue
      channel.ack(originalMsg);
      
      // Call error handler for final failure
      if (handler.onError) {
        try {
          const error: Error = new Error(result.error?.message || 'Handler failed');
          if (result.error?.stack) {
            error.stack = result.error.stack;
          }
          await handler.onError(error, message, null as any);
        } catch (errorHandlerError) {
          this.logger.error('Error in onError handler', errorHandlerError);
        }
      }
    }
  }

  /**
   * Handle unexpected errors during message processing
   */
  private async handleUnexpectedError(
    error: any,
    pattern: string,
    message: IQueueMessage,
    originalMsg: Message,
    channel: Channel,
    duration: number,
  ): Promise<void> {
    this.logger.error(
      `💥 Unexpected error [${pattern}] (${duration}ms)`,
      {
        error: error.message,
        stack: error.stack,
        messageId: message.metadata.messageId,
      }
    );

    // Acknowledge to prevent infinite loop on unexpected errors
    channel.ack(originalMsg);

    // Call error handler if available
    const handler: IQueueHandler | undefined = this.queueRegistry.getHandler(pattern);
    if (handler?.onError) {
      try {
        await handler.onError(error, message, null as any);
      } catch (errorHandlerError) {
        this.logger.error('Error in onError handler', errorHandlerError);
      }
    }
  }

  /**
   * Collect and report handler metrics
   */
  private async collectMetrics(
    handler: IQueueHandler,
    pattern: string,
    startTime: number,
    duration: number,
    result: IHandlerResult,
    message: IQueueMessage,
  ): Promise<void> {
    if (!handler.onMetrics) {
      return;
    }

    const metrics: IHandlerMetrics = {
      handlerName: handler.getHandlerName?.() || handler.constructor.name,
      pattern,
      startTime,
      endTime: Date.now(),
      duration,
      success: result.success,
      retryCount: message.metadata.retryCount || 0,
      errorCode: result.error?.code,
    };

    try {
      await handler.onMetrics(metrics);
    } catch (metricsError) {
      this.logger.error('Error collecting metrics', metricsError);
    }
  }

  /**
   * Generate unique message ID
   */
  private generateMessageId(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(7)}`;
  }
}