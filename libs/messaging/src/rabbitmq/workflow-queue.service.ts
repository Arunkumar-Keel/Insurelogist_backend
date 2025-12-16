import { ResponseFactory } from '@app/shared';
import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as amqp from 'amqplib';

export interface WorkflowQueueMessage {
  workflowInstanceId: string;
  workflowCode: string;
  insurerRegistryId: string;
  inputData: Record<string, any>;
  priority?: number;
  metadata?: Record<string, any>;
}

@Injectable()
export class WorkflowQueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(WorkflowQueueService.name);
  private connection: amqp.Connection | null = null;
  private channel: amqp.Channel | null = null;
  private readonly QUEUE_NAME = 'workflow-execution-queue';
  private readonly DEAD_LETTER_QUEUE = 'workflow-execution-dlq';
  private readonly MAX_RETRY_ATTEMPTS = 3;

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit() {
    try {
      await this.connect();
    } catch (error) {
      this.logger.error('Failed to initialize RabbitMQ connection', {
        error: error.message
      });
    }
  }

  async onModuleDestroy() {
    await this.disconnect();
  }

  private async connect(): Promise<void> {
    try {
      const rabbitmqUrl = this.configService.get<string>('RABBITMQ_URL', 'amqp://localhost:5672');
      
      this.connection = await amqp.connect(rabbitmqUrl);
      this.channel = await this.connection.createChannel();

      // Setup dead letter queue
      await this.channel.assertQueue(this.DEAD_LETTER_QUEUE, {
        durable: true
      });

      // Setup main queue with dead letter exchange
      await this.channel.assertQueue(this.QUEUE_NAME, {
        durable: true,
        deadLetterExchange: '',
        deadLetterRoutingKey: this.DEAD_LETTER_QUEUE,
        arguments: {
          'x-max-priority': 10 // Enable priority queue
        }
      });

      // Set prefetch to 1 for sequential processing
      await this.channel.prefetch(1);

      this.logger.log('RabbitMQ connection established', {
        queue: this.QUEUE_NAME,
        dlq: this.DEAD_LETTER_QUEUE
      });

      // Handle connection errors
      this.connection.on('error', (err) => {
        this.logger.error('RabbitMQ connection error', { error: err.message });
      });

      this.connection.on('close', () => {
        this.logger.warn('RabbitMQ connection closed, attempting reconnect...');
        setTimeout(() => this.connect(), 5000);
      });

    } catch (error) {
      this.logger.error('Failed to connect to RabbitMQ', {
        error: error.message,
        stack: error.stack
      });
      throw error;
    }
  }

  private async disconnect(): Promise<void> {
    try {
      if (this.channel) {
        await this.channel.close();
      }
      if (this.connection) {
        await this.connection.close();
      }
      this.logger.log('RabbitMQ connection closed gracefully');
    } catch (error) {
      this.logger.error('Error closing RabbitMQ connection', {
        error: error.message
      });
    }
  }

  /**
   * Enqueue workflow for sequential processing
   */
  async enqueueWorkflow(message: WorkflowQueueMessage): Promise<void> {
    if (!this.channel) {
      ResponseFactory.serviceUnavailable('Queue service is not available');
    }

    try {
      const messageBuffer = Buffer.from(JSON.stringify(message));
      const priority = message.priority || 5; // Default priority

      const success = this.channel.sendToQueue(
        this.QUEUE_NAME,
        messageBuffer,
        {
          persistent: true,
          priority,
          headers: {
            'x-retry-count': 0,
            'x-enqueued-at': new Date().toISOString()
          }
        }
      );

      if (!success) {
        ResponseFactory.serviceUnavailable('Failed to enqueue workflow - queue is full');
      }

      this.logger.log('Workflow enqueued successfully', {
        workflowInstanceId: message.workflowInstanceId,
        workflowCode: message.workflowCode,
        priority
      });

    } catch (error) {
      this.logger.error('Failed to enqueue workflow', {
        workflowInstanceId: message.workflowInstanceId,
        error: error.message
      });
      ResponseFactory.internalError(`Failed to enqueue workflow: ${error.message}`);
    }
  }

  /**
   * Start consuming workflows from queue
   */
  async startConsuming(
    handler: (message: WorkflowQueueMessage) => Promise<void>
  ): Promise<void> {
    if (!this.channel) {
      throw new Error('Channel not initialized');
    }

    this.logger.log('Starting workflow queue consumer');

    await this.channel.consume(
      this.QUEUE_NAME,
      async (msg) => {
        if (!msg) return;

        const retryCount = msg.properties.headers['x-retry-count'] || 0;

        try {
          const message: WorkflowQueueMessage = JSON.parse(msg.content.toString());

          this.logger.log('Processing workflow from queue', {
            workflowInstanceId: message.workflowInstanceId,
            retryCount
          });

          await handler(message);

          // Acknowledge successful processing
          this.channel!.ack(msg);

          this.logger.log('Workflow processed successfully', {
            workflowInstanceId: message.workflowInstanceId
          });

        } catch (error) {
          this.logger.error('Workflow processing failed', {
            retryCount,
            error: error.message
          });

          // Retry logic
          if (retryCount < this.MAX_RETRY_ATTEMPTS) {
            // Requeue with incremented retry count
            const newHeaders = {
              ...msg.properties.headers,
              'x-retry-count': retryCount + 1
            };

            this.channel!.sendToQueue(
              this.QUEUE_NAME,
              msg.content,
              {
                ...msg.properties,
                headers: newHeaders
              }
            );

            this.channel!.ack(msg);

            this.logger.warn('Workflow requeued for retry', {
              retryCount: retryCount + 1,
              maxRetries: this.MAX_RETRY_ATTEMPTS
            });
          } else {
            // Max retries reached, send to DLQ
            this.logger.error('Max retries reached, sending to DLQ', {
              retryCount
            });
            this.channel!.nack(msg, false, false);
          }
        }
      },
      {
        noAck: false // Manual acknowledgment for reliability
      }
    );
  }

  /**
   * Get queue statistics
   */
  async getQueueStats(): Promise<{ messageCount: number; consumerCount: number }> {
    if (!this.channel) {
      return { messageCount: 0, consumerCount: 0 };
    }

    try {
      const queueInfo = await this.channel.checkQueue(this.QUEUE_NAME);
      return {
        messageCount: queueInfo.messageCount,
        consumerCount: queueInfo.consumerCount
      };
    } catch (error) {
      this.logger.error('Failed to get queue stats', { error: error.message });
      return { messageCount: 0, consumerCount: 0 };
    }
  }
}