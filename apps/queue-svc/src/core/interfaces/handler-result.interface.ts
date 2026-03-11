export interface IHandlerError {
  readonly message: string;
  readonly code?: string;
  readonly stack?: string;
  readonly details?: Record<string, any>;
  readonly isRetryable?: boolean;
  readonly statusCode?: number;
}

export interface IHandlerResult<TData = any> {
  readonly success: boolean;
  readonly data?: TData;
  readonly error?: IHandlerError;
  readonly shouldRetry?: boolean;
  readonly retryAfter?: number;
  readonly metadata?: Record<string, any>;
}

export interface IHandlerMetrics {
  readonly handlerName: string;
  readonly pattern: string;
  readonly startTime: number;
  readonly endTime: number;
  readonly duration: number;
  readonly success: boolean;
  readonly retryCount: number;
  readonly errorCode?: string;
}