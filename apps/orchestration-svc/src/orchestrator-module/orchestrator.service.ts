import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { WorkflowExecutorService } from './WorkflowExecutorService';

@Injectable()
export class WorkflowOrchestratorService {
  private readonly logger = new Logger(WorkflowOrchestratorService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly workflowExecutor: WorkflowExecutorService
  ) {}

  /**
   * Main entry point - Create and execute workflow orchestration
   */
  async createExecuteWorkFlow(request: any): Promise<any> {
    try {
      this.logger.log('Starting workflow orchestration', {
        workflowCode: request.workflowCode,
        insurerRegistryId: request.insurerRegistryId
      });

      // Step 1: Load workflow definition from database
      const workflowDefinition = await this.loadWorkflowDefinition(
        request.workflowCode,
        request.insurerRegistryId
      );

      this.logger.debug('Workflow definition loaded', {
        workflowId: workflowDefinition.id,
        stepCount: workflowDefinition.steps?.length || 0
      });

      // Step 2: Create workflow instance
      const workflowInstance = await this.createWorkflowInstance(
        workflowDefinition.id,
        request.insurerRegistryId,
        request.inputData,
        request.metadata
      );

      this.logger.log('Workflow instance created', {
        workflowInstanceId: workflowInstance.id
      });

      // Step 3: Execute workflow
      const executionResult = await this.workflowExecutor.executeWorkflow(
        workflowInstance,
        workflowDefinition,
        request.inputData
      );

      // Step 4: Update workflow instance with final status
      await this.updateWorkflowInstance(
        workflowInstance.id,
        executionResult.success ? 'completed' : 'failed',
        executionResult
      );

      this.logger.log('Workflow orchestration completed', {
        workflowInstanceId: workflowInstance.id,
        success: executionResult.success
      });

      return {
        workflowInstanceId: workflowInstance.id,
        success: executionResult.success,
        outputData: executionResult.outputData,
        error: executionResult.error
      };

    } catch (error) {
      this.logger.error('Workflow orchestration failed', {
        workflowCode: request.workflowCode,
        error: error.message,
        stack: error.stack
      });

      throw new Error(`Workflow orchestration failed: ${error.message}`);
    }
  }

  /**
   * Get workflow execution status
   */
  async getWorkflowStatus(workflowInstanceId: string): Promise<any> {
    try {
      const workflowInstance = await this.prisma.workflowInstance.findUnique({
        where: {
          id: workflowInstanceId
        },
        include: {
          workflowDefinition: {
            include: {
              steps: {
                where: {
                  isActive: true,
                  isDeleted: false
                },
                orderBy: {
                  stepOrder: 'asc'
                }
              }
            }
          },
          status: true,
          stepInstances: {
            include: {
              step: true,
              status: true
            },
            orderBy: {
              createdAt: 'asc'
            }
          }
        }
      });

      if (!workflowInstance) {
        throw new Error(`Workflow instance not found: ${workflowInstanceId}`);
      }

      return {
        workflowInstanceId: workflowInstance.id,
        workflowCode: workflowInstance.workflowDefinition.code,
        workflowName: workflowInstance.workflowDefinition.name,
        status: workflowInstance.status.keyName,
        startedAt: workflowInstance.startedAt,
        completedAt: workflowInstance.completedAt,
        errorMessage: workflowInstance.errorMessage,
        contextData: workflowInstance.contextData,
        steps: workflowInstance.stepInstances.map(stepInstance => ({
          stepId: stepInstance.id,
          stepCode: stepInstance.step.stepCode,
          stepName: stepInstance.step.stepName,
          stepOrder: stepInstance.step.stepOrder,
          status: stepInstance.status.keyName,
          inputData: stepInstance.inputData,
          outputData: stepInstance.outputData,
          startedAt: stepInstance.startedAt,
          completedAt: stepInstance.completedAt,
          errorMessage: stepInstance.errorMessage,
          retryCount: stepInstance.retryCount
        })),
        totalSteps: workflowInstance.workflowDefinition.steps.length,
        completedSteps: workflowInstance.stepInstances.filter(
          si => si.status.keyName === 'completed'
        ).length,
        failedSteps: workflowInstance.stepInstances.filter(
          si => si.status.keyName === 'failed'
        ).length
      };
    } catch (error) {
      this.logger.error('Failed to get workflow status', {
        workflowInstanceId,
        error: error.message
      });
      throw error;
    }
  }

  /**
   * List workflows for an insurer
   */
  async listWorkflows(
    insurerRegistryId: string,
    gProductId?: string
  ): Promise<any[]> {
    try {
      const where: any = {
        iRegistryId: insurerRegistryId,
        isActive: true,
        isDeleted: false
      };

      if (gProductId) {
        where.gProductId = gProductId;
      }

      const workflows = await this.prisma.workflowDictionary.findMany({
        where,
        include: {
          steps: {
            where: {
              isActive: true,
              isDeleted: false
            },
            orderBy: {
              stepOrder: 'asc'
            },
            include: {
              stepType: true
            }
          },
          workflowCategory: true
        },
        orderBy: {
          createdAt: 'desc'
        }
      });

      return workflows.map(wf => ({
        id: wf.id,
        code: wf.code,
        name: wf.name,
        description: wf.description,
        version: wf.version,
        gProductId: wf.gProductId,
        category: wf.workflowCategory?.keyName,
        stepCount: wf.steps.length,
        steps: wf.steps.map(s => ({
          stepCode: s.stepCode,
          stepName: s.stepName,
          stepType: s.stepType.keyName,
          stepOrder: s.stepOrder,
          isOptional: s.isOptional
        })),
        effectiveFrom: wf.effectiveFrom,
        effectiveTo: wf.effectiveTo
      }));
    } catch (error) {
      this.logger.error('Failed to list workflows', {
        insurerRegistryId,
        gProductId,
        error: error.message
      });
      throw error;
    }
  }

  /**
   * Cancel a running workflow
   */
  async cancelWorkflow(
    workflowInstanceId: string,
    reason?: string
  ): Promise<any> {
    try {
      // Get current workflow instance
      const workflowInstance = await this.prisma.workflowInstance.findUnique({
        where: { id: workflowInstanceId },
        include: {
          status: true,
          stepInstances: {
            include: {
              status: true
            }
          }
        }
      });

      if (!workflowInstance) {
        throw new Error(`Workflow instance not found: ${workflowInstanceId}`);
      }

      // Check if workflow can be cancelled
      const currentStatus = workflowInstance.status.keyName;
      if (!['running', 'pending', 'paused'].includes(currentStatus)) {
        throw new Error(
          `Cannot cancel workflow in status: ${currentStatus}`
        );
      }

      // Get cancelled status ID
      const cancelledStatus : any = await this.prisma.orchestKeyValueStore.findFirst({
        where: {
          keyName: 'cancelled',
          category: {
            categoryName: 'WorkflowStatus'
          },
          isActive: true,
          isDeleted: false
        }
      });

      // Update workflow instance
      await this.prisma.workflowInstance.update({
        where: { id: workflowInstanceId },
        data: {
          workflowStatusId: cancelledStatus.id,
          errorMessage: reason || 'Workflow cancelled by user',
          completedAt: new Date()
        }
      });

      // Cancel running step instances
      const runningStepStatus : any = await this.prisma.orchestKeyValueStore.findFirst({
        where: {
          keyName: 'running',
          category: {
            categoryName: 'WorkflowStepStatus'
          }
        }
      });

      const cancelledStepStatus : any = await this.prisma.orchestKeyValueStore.findFirst({
        where: {
          keyName: 'cancelled',
          category: {
            categoryName: 'WorkflowStepStatus'
          }
        }
      });

      await this.prisma.workflowStepInstance.updateMany({
        where: {
          workflowInstanceId,
          stepStatusId: runningStepStatus.id
        },
        data: {
          stepStatusId: cancelledStepStatus.id,
          errorMessage: 'Cancelled due to workflow cancellation',
          completedAt: new Date()
        }
      });

      this.logger.log('Workflow cancelled', {
        workflowInstanceId,
        reason
      });

      return {
        workflowInstanceId,
        status: 'cancelled',
        reason
      };
    } catch (error) {
      this.logger.error('Failed to cancel workflow', {
        workflowInstanceId,
        error: error.message
      });
      throw error;
    }
  }

  /**
   * Retry a failed workflow step
   */
  async retryWorkflowStep(
    workflowInstanceId: string,
    stepCode: string,
    inputData?: Record<string, any>
  ): Promise<any> {
    try {
      // Get workflow instance with step instances
      const workflowInstance = await this.prisma.workflowInstance.findUnique({
        where: { id: workflowInstanceId },
        include: {
          workflowDefinition: {
            include: {
              steps: {
                where: {
                  stepCode,
                  isActive: true,
                  isDeleted: false
                },
                include: {
                  stepType: true
                }
              }
            }
          },
          stepInstances: {
            where: {
              step: {
                stepCode
              }
            },
            include: {
              step: true,
              status: true
            }
          }
        }
      });

      if (!workflowInstance) {
        throw new Error(`Workflow instance not found: ${workflowInstanceId}`);
      }

      const step = workflowInstance.workflowDefinition.steps[0];
      if (!step) {
        throw new Error(`Step not found: ${stepCode}`);
      }

      const stepInstance : any = workflowInstance.stepInstances[0];
      if (!stepInstance) {
        throw new Error(`Step instance not found for: ${stepCode}`);
      }

      // Check if step is in failed state
      if (stepInstance.status.keyName !== 'failed') {
        throw new Error(
          `Cannot retry step in status: ${stepInstance.status.keyName}`
        );
      }

      // Update step instance to pending for retry
      const pendingStatus : any = await this.prisma.orchestKeyValueStore.findFirst({
        where: {
          keyName: 'pending',
          category: {
            categoryName: 'WorkflowStepStatus'
          }
        }
      });

      await this.prisma.workflowStepInstance.update({
        where: { id: stepInstance.id },
        data: {
          stepStatusId: pendingStatus.id,
          errorMessage: null,
          retryCount: stepInstance.retryCount + 1,
          inputData: inputData || stepInstance.inputData
        }
      });

      // Execute the step
      const executionContext = {
        workflowInstanceId,
        insurerRegistryId: workflowInstance.iRegistryId,
        retryAttempt: stepInstance.retryCount + 1
      };

      const stepExecutor = this.workflowExecutor['stepExecutor'];
      const result : any = await stepExecutor.executeStep(
        stepInstance,
        step,
        inputData || stepInstance.inputData,
        executionContext
      );

      // Update step instance with result
      const statusKeyName = result.success ? 'completed' : 'failed';
      const status : any = await this.prisma.orchestKeyValueStore.findFirst({
        where: {
          keyName: statusKeyName,
          category: {
            categoryName: 'WorkflowStepStatus'
          }
        }
      });

      await this.prisma.workflowStepInstance.update({
        where: { id: stepInstance.id },
        data: {
          stepStatusId: status.id,
          outputData: result.outputData,
          errorMessage: result.error?.message,
          completedAt: new Date()
        }
      });

      this.logger.log('Step retry completed', {
        workflowInstanceId,
        stepCode,
        success: result.success,
        retryCount: stepInstance.retryCount + 1
      });

      return {
        workflowInstanceId,
        stepCode,
        success: result.success,
        outputData: result.outputData,
        error: result.error,
        retryCount: stepInstance.retryCount + 1
      };
    } catch (error) {
      this.logger.error('Failed to retry workflow step', {
        workflowInstanceId,
        stepCode,
        error: error.message
      });
      throw error;
    }
  }

  /**
   * Load workflow definition with all steps from database
   */
  private async loadWorkflowDefinition(
    workflowCode: string,
    insurerRegistryId: string
  ): Promise<any> {
    try {
      const workflow = await this.prisma.workflowDictionary.findFirst({
        where: {
          code: workflowCode,
          iRegistryId: insurerRegistryId,
          isActive: true,
          isDeleted: false
        },
        include: {
          steps: {
            where: {
              isActive: true,
              isDeleted: false
            },
            include: {
              stepType: true,
              dependencies: {
                where: {
                  isActive: true,
                  isDeleted: false
                },
                include: {
                  dependencyType: true
                }
              }
            },
            orderBy: {
              stepOrder: 'asc'
            }
          }
        }
      });

      if (!workflow) {
        throw new Error(
          `Workflow definition not found: ${workflowCode} for registry: ${insurerRegistryId}`
        );
      }

      return workflow;
    } catch (error) {
      this.logger.error('Failed to load workflow definition', {
        workflowCode,
        insurerRegistryId,
        error: error.message
      });
      throw error;
    }
  }

  /**
   * Create workflow instance in database
   */
  private async createWorkflowInstance(
    workflowDictionaryId: string,
    insurerRegistryId: string,
    inputData: Record<string, any>,
    metadata?: Record<string, any>
  ): Promise<any> {
    try {
      const runningStatus = await this.prisma.orchestKeyValueStore.findFirst({
        where: {
          keyName: 'running',
          category: {
            categoryName: 'WorkflowStatus'
          },
          isActive: true,
          isDeleted: false
        }
      });

      if (!runningStatus) {
        throw new Error('Workflow status "running" not found in key-value store');
      }

      const instance = await this.prisma.workflowInstance.create({
        data: {
          workflowDictionaryId,
          iRegistryId: insurerRegistryId,
          workflowStatusId: runningStatus.id,
          contextData: {
            ...inputData,
            metadata
          },
          startedAt: new Date()
        }
      });

      return instance;
    } catch (error) {
      this.logger.error('Failed to create workflow instance', {
        workflowDictionaryId,
        error: error.message
      });
      throw error;
    }
  }

  /**
   * Update workflow instance with final status
   */
  private async updateWorkflowInstance(
    workflowInstanceId: string,
    statusName: string,
    executionResult: any
  ): Promise<void> {
    try {
      const status = await this.prisma.orchestKeyValueStore.findFirst({
        where: {
          keyName: statusName,
          category: {
            categoryName: 'WorkflowStatus'
          },
          isActive: true,
          isDeleted: false
        }
      });

      if (!status) {
        this.logger.warn(`Status "${statusName}" not found, using existing status`);
        return;
      }

      await this.prisma.workflowInstance.update({
        where: { id: workflowInstanceId },
        data: {
          workflowStatusId: status.id,
          contextData: executionResult.outputData || undefined,
          errorMessage: executionResult.error?.message || null,
          completedAt: new Date()
        }
      });
    } catch (error) {
      this.logger.error('Failed to update workflow instance', {
        workflowInstanceId,
        error: error.message
      });
    }
  }
}