import { HttpStatus } from '@nestjs/common';
import { QueueException } from './queue.exception';

export class InvalidMessageException extends QueueException {
  constructor(
    message: string,
    public readonly validationErrors: string[],
    public readonly receivedData?: any,
  ) {
    super(
      message,
      HttpStatus.BAD_REQUEST,
      {
        validationErrors,
        receivedData,
      },
    );
  }
}