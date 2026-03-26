import { Injectable, SetMetadata } from '@nestjs/common';

export const QUEUE_HANDLER_METADATA: string = 'queue:handler';

export interface IQueueHandlerMetadata {
  readonly pattern?: string;
  readonly description?: string;
  readonly priority?: number;
}

/**
 * Decorator to mark a class as a queue message handler
 * Classes decorated with @QueueHandler() are automatically discovered
 * and registered with the queue registry on application startup
 * 
 * @param metadata - Optional metadata for the handler
 * 
 * @example
 * ```typescript
 * @QueueHandler()
 * export class OrderCreatedHandler implements IQueueHandler {
 *   getPattern(): string { return 'order.created'; }
 *   async handle(message: IQueueMessage, context: RmqContext): Promise<IHandlerResult> {
 *     // Handler logic
 *     return { success: true };
 *   }
 * }
 * ```
 */
export function QueueHandler(metadata?: IQueueHandlerMetadata): ClassDecorator {
  return (target: object): void => {
    Reflect.defineMetadata(QUEUE_HANDLER_METADATA, metadata || {}, target);
    Injectable()(target as any);
  };
}