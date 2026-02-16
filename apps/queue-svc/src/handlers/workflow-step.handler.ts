import { Injectable, Logger, Controller } from '@nestjs/common';
import { EventPattern, Payload, Ctx, RmqContext } from '@nestjs/microservices';
import { DynamicGrpcValidationService } from '@app/shared/grpc/validation/dynamic-grpc-validation.service';

/**
 * Step execution message structure
 */
export interface IStepExecutionMessage {
  readonly workflowInstanceId: string;
  readonly stepId: string;
  readonly stepInstanceId: string;
  readonly stepCode: string;
  readonly stepType: string;
  readonly input: Record<string, any>;
  readonly executionContext: Record<string, any>;
  readonly config: any;
  readonly isOptional: boolean;
  readonly retryCount?: number;
}

/**
 * gRPC request structure for step execution
 */
interface IStepExecutionRequest {
  readonly workflowInstanceId: string;
  readonly stepId: string;
  readonly stepInstanceId: string;
  readonly stepCode: string;
  readonly stepType: string;
  readonly inputJson: string;
  readonly executionContextJson: string;
  readonly configJson: string;
  readonly isOptional: boolean;
  readonly retryCount: number;
}

/**
 * gRPC response structure for step execution
 */
interface IStepExecutionResponse {
  readonly success: boolean;
  readonly outputDataJson?: string;
  readonly error?: {
    readonly code: string;
    readonly message: string;
    readonly userMessage?: string;
    readonly retryable?: boolean;
    readonly detailsJson?: string;
  };
  readonly metadata?: {
    readonly durationMs: number;
    readonly retryCount: number;
    readonly statusCode?: number;
    readonly timestamp: string;
  };
}

@Controller()
@Injectable()
export class WorkflowStepHandler {
  private readonly logger: Logger = new Logger(WorkflowStepHandler.name);

  constructor(
    private readonly grpcValidator: DynamicGrpcValidationService,
  ) {}

  /**
   * Handle workflow step execution via gRPC
   */
  @EventPattern('workflow.step.execute')
  async handleStepExecution(
    @Payload() data: IStepExecutionMessage,
    @Ctx() context: RmqContext,
  ): Promise<void> {
    const startTime: number = Date.now();
    const channel = context.getChannelRef();
    const originalMsg = context.getMessage();
    const retryCount: number = this.getRetryCount(originalMsg);

    this.logger.log(`🔄 Processing step via gRPC: ${data.stepCode}`, {
      workflowInstanceId: data.workflowInstanceId,
      stepInstanceId: data.stepInstanceId,
      stepType: data.stepType,
      retryCount,
    });

    try {
      // Validate message
      if (!this.validateMessage(data)) {
        this.logger.error('❌ Message validation failed', {
          stepCode: data.stepCode,
        });
        channel.nack(originalMsg, false, false); // Don't requeue invalid messages
        return;
      }

      // Prepare gRPC request
      const grpcRequest: IStepExecutionRequest = {
        workflowInstanceId: data.workflowInstanceId,
        stepId: data.stepId,
        stepInstanceId: data.stepInstanceId,
        stepCode: data.stepCode,
        stepType: data.stepType,
        inputJson: JSON.stringify(data.input),
        executionContextJson: JSON.stringify(data.executionContext),
        configJson: JSON.stringify(data.config || {}),
        isOptional: data.isOptional,
        retryCount,
      };

      this.logger.debug('📤 Calling orchestration service via gRPC', {
        stepCode: data.stepCode,
        stepInstanceId: data.stepInstanceId,
        retryCount,
      });

      // Call orchestration service via gRPC
      const result: IStepExecutionResponse = await this.grpcValidator.executeWorkflowStep(
        grpcRequest,
      );

      const executionTime: number = Date.now() - startTime;

      this.logger.log(
        `${result.success ? '✅' : '❌'} Step completed via gRPC: ${data.stepCode} (${executionTime}ms)`,
        {
          workflowInstanceId: data.workflowInstanceId,
          stepInstanceId: data.stepInstanceId,
          success: result.success,
          hasOutput: !!result.outputDataJson,
          hasError: !!result.error,
          duration: executionTime,
        },
      );

      // Handle success or failure
      if (result.success) {
        this.logger.log('✅ Step executed successfully, acknowledging message', {
          stepCode: data.stepCode,
          stepInstanceId: data.stepInstanceId,
        });
        channel.ack(originalMsg);
      } else if (result.error?.retryable && retryCount < this.getMaxRetries()) {
        this.logger.warn('🔄 Step failed but is retryable, requeuing message', {
          stepCode: data.stepCode,
          stepInstanceId: data.stepInstanceId,
          errorCode: result.error.code,
          errorMessage: result.error.message,
          retryCount,
          maxRetries: this.getMaxRetries(),
        });
        
        // Increment retry count in message headers
        this.incrementRetryCount(originalMsg);
        
        // Requeue message
        channel.nack(originalMsg, false, true);
      } else {
        this.logger.error('❌ Step failed, not retrying', {
          stepCode: data.stepCode,
          stepInstanceId: data.stepInstanceId,
          errorCode: result.error?.code,
          errorMessage: result.error?.message,
          retryable: result.error?.retryable,
          retryCount,
        });
        
        // Don't requeue - step failed permanently
        channel.nack(originalMsg, false, false);
      }

    } catch (error) {
      const executionTime: number = Date.now() - startTime;
      const errorMessage: string = error instanceof Error ? error.message : String(error);
      const errorStack: string | undefined = error instanceof Error ? error.stack : undefined;

      this.logger.error(`💥 gRPC call failed: ${data.stepCode}`, {
        error: errorMessage,
        stack: errorStack,
        workflowInstanceId: data.workflowInstanceId,
        stepInstanceId: data.stepInstanceId,
        executionTime,
        retryCount,
      });

      // Check if error is retryable
      if (this.isRetryableError(error) && retryCount < this.getMaxRetries()) {
        this.logger.warn('🔄 gRPC error is retryable, requeuing message', {
          stepCode: data.stepCode,
          error: errorMessage,
          retryCount,
          maxRetries: this.getMaxRetries(),
        });
        
        // Increment retry count
        this.incrementRetryCount(originalMsg);
        
        // Requeue message
        channel.nack(originalMsg, false, true);
      } else {
        this.logger.error('❌ gRPC error is not retryable or max retries reached', {
          stepCode: data.stepCode,
          error: errorMessage,
          retryCount,
          maxRetries: this.getMaxRetries(),
        });
        
        // Don't requeue
        channel.nack(originalMsg, false, false);
      }
    }
  }

  /**
   * Validate incoming message
   */
  private validateMessage(data: IStepExecutionMessage): boolean {
    const requiredFields: Array<keyof IStepExecutionMessage> = [
      'workflowInstanceId',
      'stepId',
      'stepInstanceId',
      'stepCode',
      'stepType',
    ];

    const missingFields: Array<keyof IStepExecutionMessage> = requiredFields.filter(
      (field: keyof IStepExecutionMessage) => !data[field],
    );

    if (missingFields.length > 0) {
      this.logger.error('❌ Validation failed: missing required fields', {
        missingFields,
        stepCode: data.stepCode,
      });
      return false;
    }

    // Validate data types
    if (typeof data.input !== 'object' || data.input === null) {
      this.logger.error('❌ Validation failed: input must be an object', {
        stepCode: data.stepCode,
      });
      return false;
    }

    if (typeof data.executionContext !== 'object' || data.executionContext === null) {
      this.logger.error('❌ Validation failed: executionContext must be an object', {
        stepCode: data.stepCode,
      });
      return false;
    }

    return true;
  }

  /**
   * Get retry count from message headers
   */
  private getRetryCount(message: any): number {
    return message.properties?.headers?.['x-retry-count'] || 0;
  }

  /**
   * Increment retry count in message headers
   */
  private incrementRetryCount(message: any): void {
    if (!message.properties.headers) {
      message.properties.headers = {};
    }
    const currentCount = message.properties.headers['x-retry-count'] || 0;
    message.properties.headers['x-retry-count'] = currentCount + 1;
  }

  /**
   * Get max retries from environment
   */
  private getMaxRetries(): number {
    return parseInt(process.env.QUEUE_MAX_RETRIES || '3', 10);
  }

  /**
   * Determine if error is retryable based on error type
   */
  private isRetryableError(error: unknown): boolean {
    if (!(error instanceof Error)) {
      return false;
    }

    // gRPC error codes that should be retried
    const retryableGrpcErrors: string[] = [
      'UNAVAILABLE',        // Service unavailable
      'DEADLINE_EXCEEDED',  // Request timeout
      'INTERNAL',           // Internal server error
      'UNKNOWN',            // Unknown error
      'RESOURCE_EXHAUSTED', // Rate limit or resource exhausted
    ];

    // Network errors that should be retried
    const retryableNetworkErrors: string[] = [
      'ECONNREFUSED',  // Connection refused
      'ETIMEDOUT',     // Connection timeout
      'ENOTFOUND',     // DNS lookup failed
      'ECONNRESET',    // Connection reset
      'EPIPE',         // Broken pipe
      'EAI_AGAIN',     // DNS lookup timed out
    ];

    // General error messages that indicate transient issues
    const retryableMessages: string[] = [
      'Network error',
      'Connection timeout',
      'Connection closed',
      'Socket timeout',
      'Request timeout',
      'Service unavailable',
      'Temporary failure',
      'Database connection',
      'Lock timeout',
    ];

    const errorMessage: string = error.message.toLowerCase();
    const errorName: string = error.name;

    // Check gRPC errors
    if (retryableGrpcErrors.some((code: string) => errorMessage.includes(code.toLowerCase()))) {
      return true;
    }

    // Check network errors
    if (retryableNetworkErrors.some((code: string) => errorName === code)) {
      return true;
    }

    // Check error messages
    if (retryableMessages.some((msg: string) => errorMessage.includes(msg.toLowerCase()))) {
      return true;
    }

    return false;
  }
}