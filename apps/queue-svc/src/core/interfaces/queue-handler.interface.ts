import { RmqContext } from '@nestjs/microservices';
import { IQueueMessage } from './queue-message.interface';
import { IHandlerResult, IHandlerMetrics } from './handler-result.interface';

export interface IQueueHandler<TData = any, TResult = any> {
  /**
   * Get the event pattern this handler responds to
   * @returns The pattern string (e.g., 'order.created', 'user.registered')
   */
  getPattern(): string;

  /**
   * Get the handler name for logging and metrics
   * @returns The handler name
   */
  getHandlerName?(): string;

  /**
   * Handle the queue message
   * @param message - The queue message with typed data and metadata
   * @param context - RabbitMQ context for accessing channel and message info
   * @returns HandlerResult indicating success/failure and retry behavior
   */
  handle(
    message: IQueueMessage<TData>,
    context: RmqContext,
  ): Promise<IHandlerResult<TResult>>;

  /**
   * Validate message before processing
   * @param message - The queue message to validate
   * @returns true if message is valid, false otherwise
   * @throws InvalidMessageException if validation fails with details
   */
  validate?(message: IQueueMessage<TData>): Promise<boolean>;

  /**
   * Called before handler execution
   * @param message - The queue message about to be processed
   */
  beforeHandle?(message: IQueueMessage<TData>): Promise<void>;

  /**
   * Called after successful handler execution
   * @param result - The result from the handler
   * @param message - The original queue message
   */
  afterHandle?(
    result: IHandlerResult<TResult>,
    message: IQueueMessage<TData>,
  ): Promise<void>;

  /**
   * Called when handler fails after all retries
   * @param error - The error that occurred
   * @param message - The original queue message
   * @param context - RabbitMQ context
   */
  onError?(
    error: Error,
    message: IQueueMessage<TData>,
    context: RmqContext,
  ): Promise<void>;

  /**
   * Determine if an error should trigger a retry
   * @param error - The error that occurred
   * @param retryCount - Current retry attempt number
   * @returns true if should retry, false otherwise
   */
  shouldRetry?(error: Error, retryCount: number): boolean;

  /**
   * Called after handler execution for metrics collection
   * @param metrics - Handler execution metrics
   */
  onMetrics?(metrics: IHandlerMetrics): Promise<void>;
}