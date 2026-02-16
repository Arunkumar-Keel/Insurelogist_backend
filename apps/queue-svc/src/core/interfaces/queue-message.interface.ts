import { MessagePriority } from "../enums/queue-status.enum";

export interface IQueueMessageMetadata {
  readonly messageId: string;
  readonly timestamp: Date;
  readonly retryCount: number;
  readonly correlationId?: string;
  readonly userId?: string;
  readonly source?: string;
  readonly priority?: MessagePriority;
  readonly expiresAt?: Date;
  readonly traceId?: string;
  readonly spanId?: string;
  readonly parentSpanId?: string;
  readonly tags?: Record<string, string>;
  readonly [key: string]: any;
}

export interface IQueueMessage<TData = any> {
  readonly data: TData;
  readonly metadata: IQueueMessageMetadata;
}

export interface IMessageContext {
  readonly pattern: string;
  readonly queue: string;
  readonly receivedAt: Date;
  readonly processingStartedAt?: Date;
  readonly processingCompletedAt?: Date;
}