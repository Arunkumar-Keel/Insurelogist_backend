import { HttpStatus } from '@nestjs/common';
import { QueueException } from './queue.exception';

export class HandlerNotFoundException extends QueueException {
  constructor(pattern: string, availablePatterns: string[]) {
    super(
      `No handler found for pattern: ${pattern}`,
      HttpStatus.NOT_FOUND,
      {
        pattern,
        availablePatterns,
        suggestion: 'Register a handler with @QueueHandler() decorator',
      },
    );
  }
}