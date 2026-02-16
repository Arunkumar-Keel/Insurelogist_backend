import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { DiscoveryService, ModuleRef } from '@nestjs/core';
import { IQueueHandler } from '../interfaces';
import { QUEUE_HANDLER_METADATA } from '../../decorators/queue-handler.decorator';

@Injectable()
export class QueueRegistryService implements OnModuleInit {
  private readonly logger: Logger = new Logger(QueueRegistryService.name);
  private readonly handlers: Map<string, IQueueHandler> = new Map();

  constructor(
    private readonly discoveryService: DiscoveryService,
    private readonly moduleRef: ModuleRef,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.discoverHandlers();
  }

  /**
   * Automatically discover all classes decorated with @QueueHandler
   */
  private async discoverHandlers(): Promise<void> {
    const providers: any[] = this.discoveryService.getProviders();
    let discoveredCount: number = 0;

    for (const wrapper of providers) {
      const { instance } = wrapper;
      
      if (!instance || typeof instance !== 'object') {
        continue;
      }

      const metadata: any = Reflect.getMetadata(
        QUEUE_HANDLER_METADATA,
        instance.constructor,
      );
      
      if (metadata) {
        const handler: IQueueHandler = instance as IQueueHandler;
        const pattern: string = handler.getPattern();
        
        if (!pattern || pattern.trim().length === 0) {
          this.logger.error(
            `Handler ${instance.constructor.name} has empty pattern. Skipping registration.`
          );
          continue;
        }
        
        if (this.handlers.has(pattern)) {
          this.logger.warn(
            `⚠️  Duplicate handler for pattern: ${pattern}. ` +
            `${instance.constructor.name} will override the previous handler.`
          );
        }
        
        this.handlers.set(pattern, handler);
        
        const handlerName: string = handler.getHandlerName?.() || instance.constructor.name;
        this.logger.log(`✓ Registered: ${pattern} → ${handlerName}`);
        discoveredCount++;
      }
    }

    this.logger.log(`📋 Handler discovery complete: ${discoveredCount} handler(s) registered`);
    
    if (discoveredCount === 0) {
      this.logger.warn(
        ' No handlers discovered! Make sure to:\n' +
        '   1. Create handler classes that implement IQueueHandler\n' +
        '   2. Decorate them with @QueueHandler()\n' +
        '   3. Add them to your module providers'
      );
    }
  }

  /**
   * Get handler for a specific pattern
   */
  getHandler(pattern: string): IQueueHandler | undefined {
    return this.handlers.get(pattern);
  }

  /**
   * Get all registered patterns
   */
  getAllPatterns(): string[] {
    return Array.from(this.handlers.keys());
  }

  /**
   * Check if handler exists for pattern
   */
  hasHandler(pattern: string): boolean {
    return this.handlers.has(pattern);
  }

  /**
   * Get all registered handlers
   */
  getAllHandlers(): ReadonlyMap<string, IQueueHandler> {
    return new Map(this.handlers);
  }

  /**
   * Get handler count
   */
  getHandlerCount(): number {
    return this.handlers.size;
  }

  /**
   * Manually register a handler (useful for dynamic registration)
   */
  registerHandler(pattern: string, handler: IQueueHandler): void {
    if (!pattern || pattern.trim().length === 0) {
      throw new Error('Pattern cannot be empty');
    }

    if (this.handlers.has(pattern)) {
      this.logger.warn(`Overwriting existing handler for pattern: ${pattern}`);
    }
    
    this.handlers.set(pattern, handler);
    const handlerName: string = handler.getHandlerName?.() || handler.constructor.name;
    this.logger.log(`Manually registered handler for pattern: ${pattern} → ${handlerName}`);
  }

  /**
   * Unregister a handler
   */
  unregisterHandler(pattern: string): boolean {
    const existed: boolean = this.handlers.delete(pattern);
    if (existed) {
      this.logger.log(`Unregistered handler for pattern: ${pattern}`);
    }
    return existed;
  }

  /**
   * Clear all handlers (useful for testing)
   */
  clearAllHandlers(): void {
    const count: number = this.handlers.size;
    this.handlers.clear();
    this.logger.warn(`Cleared all handlers. Removed ${count} handler(s).`);
  }
}