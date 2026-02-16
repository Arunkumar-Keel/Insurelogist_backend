import { HttpException, HttpStatus } from '@nestjs/common';

export class QueueException extends HttpException {
  constructor(
    message: string,
    statusCode: HttpStatus = HttpStatus.INTERNAL_SERVER_ERROR,
    public readonly details?: Record<string, any>,
  ) {
    super(
      {
        message,
        statusCode,
        details,
        timestamp: new Date().toISOString(),
      },
      statusCode,
    );
  }
}