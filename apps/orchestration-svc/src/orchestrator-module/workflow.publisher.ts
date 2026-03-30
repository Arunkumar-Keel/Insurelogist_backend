import { Injectable, Logger, Inject, OnModuleInit } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';

export interface StepExecutionMessage {
  workflowInstanceId: string;
  stepId: string;
  stepInstanceId: string;
  stepCode: string;
  stepType: string;
  input: Record<string, any>;
  executionContext: Record<string, any>;
  config: any;
  isOptional: boolean;
  retryCount?: number;
}

@Injectable()
export class WorkflowPublisher implements OnModuleInit {
  private readonly logger = new Logger(WorkflowPublisher.name);

  constructor(
    @Inject('WORKFLOW_QUEUE') private readonly workflowQueue: ClientProxy,
  ) {}

  async publishStepExecution(message: StepExecutionMessage): Promise<void> {
    try {
      this.workflowQueue.emit('workflow.step.execute', message);

      this.logger.debug('📤 Step job published', {
        stepCode: message.stepCode,
        stepInstanceId: message.stepInstanceId,
      });
    } catch (error) {
      this.logger.error('Failed to publish step', {
        stepCode: message.stepCode,
        error: error.message,
      });
      throw error;
    }
  }

  async publishBatchSteps(messages: StepExecutionMessage[]): Promise<void> {
    try {
      for (const message of messages) {
        this.workflowQueue.emit('workflow.step.execute', message);
      }

      this.logger.log(`📤 Published ${messages.length} steps to queue`, {
        stepCodes: messages.map(m => m.stepCode),
      });
    } catch (error) {
      this.logger.error('Failed to publish batch', error.message);
      throw error;
    }
  }

  async onModuleInit() {
    try {
      await this.workflowQueue.connect();
      this.logger.log('✅ Connected to workflow queue');
    } catch (error) {
      this.logger.warn(
        `⚠️ Failed to connect to workflow queue (RabbitMQ). Operations depending on messages won't work: ${error.message}`
      );
    }
  }
}