import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { WorkflowExecutorService } from './WorkflowExecutor.service';
import { ResponseFactory } from '@app/shared';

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
        insurerRegistryId: request.insurerRegistryId,
        entityTypeId: request.entityTypeId,
        entityId: request.entityId
      });

      

      // Validate required fields
      if (!request.workflowCode) {
        ResponseFactory.validationError(
          [{ code: 'WORKFLOW_CODE_REQUIRED', message: 'Workflow code is required' }],
          'Invalid workflow request'
        );
      }


      // Validate entity type if provided
      if (request.entityTypeId && !['quote', 'proposal', 'claim', 'policy', 'customer'].includes(request.entityTypeId)) {
        ResponseFactory.validationError(
          [{ code: 'INVALID_ENTITY_TYPE', message: 'Entity type must be one of: quote, proposal, claim, policy, customer' }],
          'Invalid entity type'
        );
      }

      // Step 1: Load workflow definition from database (with insurer override if applicable)
      const workflowDefinition = await this.loadWorkflowDefinition(
        request.workflowCode,
        request.insurerRegistryId
      );

      this.logger.debug('Workflow definition loaded', {
        workflowId: workflowDefinition.id,
        stepCount: workflowDefinition.steps?.length || 0,
        hasInsurerOverride: !!request.insurerRegistryId
      });

      // Step 2: Create workflow instance
      const workflowInstance = await this.createWorkflowInstance(
        workflowDefinition.id,
        request.insurerRegistryId,
        request.inputData,
        request.metadata,
        request.entityTypeId,
        request.entityId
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

      return ResponseFactory.success(
        {
          workflowInstanceId: workflowInstance.id,
          success: executionResult.success,
          outputData: executionResult.outputData,
          error: executionResult.error
        },
        'Workflow executed successfully'
      );
    } catch (error) {
      this.logger.error('Workflow orchestration failed', {
        workflowCode: request.workflowCode,
        error: error.message,
        stack: error.stack
      });

      // Re-throw if already an RpcException
      if (error.name === 'RpcException') {
        throw error;
      }

      ResponseFactory.internalError(
        `Workflow orchestration failed: ${error.message}`
      );
    }
  }

  /**
   * Get workflow execution status
   */
  // async getWorkflowStatus(workflowInstanceId: string): Promise<any> {
  //   try {
  //     if (!workflowInstanceId) {
  //       ResponseFactory.validationError(
  //         [{ code: 'WORKFLOW_INSTANCE_ID_REQUIRED', message: 'Workflow instance ID is required' }],
  //         'Invalid status request'
  //       );
  //     }

  //     const workflowInstance : any = await this.prisma.workflowInstance.findUnique({
  //       where: { id: workflowInstanceId },
  //       include: {
  //         workflowDefinition: {
  //           include: {
  //             steps: {
  //               where: { isActive: true, isDeleted: false },
  //               orderBy: { stepOrder: 'asc' }
  //             }
  //           }
  //         },
  //         status: true,
  //         stepInstances: {
  //           include: {
  //             step: true,
  //             stepStatus: true
  //           },
  //           orderBy: { createdAt: 'asc' }
  //         }
  //       }
  //     });

  //     if (!workflowInstance) {
  //       ResponseFactory.notFound(
  //         `Workflow instance not found: ${workflowInstanceId}`
  //       );
  //     }

  //     const statusData = {
  //       workflowInstanceId: workflowInstance.id,
  //       workflowCode: workflowInstance.workflowDefinition.code,
  //       workflowName: workflowInstance.workflowDefinition.name,
  //       status: workflowInstance.status.keyName,
  //       startedAt: workflowInstance.startedAt,
  //       completedAt: workflowInstance.completedAt,
  //       errorMessage: workflowInstance.errorMessage,
  //       contextData: workflowInstance.contextData,
  //       steps: workflowInstance.stepInstances.map(stepInstance => ({
  //         stepId: stepInstance.id,
  //         stepCode: stepInstance.step.stepCode,
  //         stepName: stepInstance.step.stepName,
  //         stepOrder: stepInstance.step.stepOrder,
  //         status: stepInstance.status.keyName,
  //         inputData: stepInstance.inputData,
  //         outputData: stepInstance.outputData,
  //         startedAt: stepInstance.startedAt,
  //         completedAt: stepInstance.completedAt,
  //         errorMessage: stepInstance.errorMessage,
  //         retryCount: stepInstance.retryCount
  //       })),
  //       totalSteps: workflowInstance.workflowDefinition.steps.length,
  //       completedSteps: workflowInstance.stepInstances.filter(
  //         si => si.status.keyName === 'completed'
  //       ).length,
  //       failedSteps: workflowInstance.stepInstances.filter(
  //         si => si.status.keyName === 'failed'
  //       ).length
  //     };

  //     return ResponseFactory.success(
  //       statusData,
  //       'Workflow status retrieved successfully'
  //     );
  //   } catch (error) {
  //     this.logger.error('Failed to get workflow status', {
  //       workflowInstanceId,
  //       error: error.message
  //     });

  //     if (error.name === 'RpcException') {
  //       throw error;
  //     }

  //     ResponseFactory.internalError(
  //       `Failed to retrieve workflow status: ${error.message}`
  //     );
  //   }
  // }

  // /**
  //  * List workflows for an insurer
  //  */
  // async listWorkflows(
  //   insurerRegistryId?: string,
  //   gProductId?: string
  // ): Promise<any> {
  //   try {
  //     const where: any = {
  //       isActive: true,
  //       isDeleted: false
  //     };

  //     // If insurerRegistryId is provided, filter by it, otherwise get all base workflows
  //     if (insurerRegistryId) {
  //       where.iRegistryId = insurerRegistryId;
  //     }

  //     if (gProductId) {
  //       where.gProductId = gProductId;
  //     }

  //     const workflows = await this.prisma.workflowDictionary.findMany({
  //       where,
  //       include: {
  //         steps: {
  //           where: { isActive: true, isDeleted: false },
  //           orderBy: { stepOrder: 'asc' },
  //           include: { stepType: true }
  //         },
  //         workflowCategory: true
  //       },
  //       orderBy: { createdAt: 'desc' }
  //     });

  //     const workflowList = workflows.map(wf => ({
  //       id: wf.id,
  //       code: wf.code,
  //       name: wf.name,
  //       description: wf.description,
  //       version: wf.version,
  //       gProductId: wf.gProductId,
  //       category: wf.workflowCategory?.keyName,
  //       stepCount: wf.steps.length,
  //       steps: wf.steps.map(s => ({
  //         stepCode: s.stepCode,
  //         stepName: s.stepName,
  //         stepType: s.stepType.keyName,
  //         stepOrder: s.stepOrder,
  //         isOptional: s.isOptional
  //       })),
  //       effectiveFrom: wf.effectiveFrom,
  //       effectiveTo: wf.effectiveTo
  //     }));

  //     return ResponseFactory.success(
  //       workflowList,
  //       `Found ${workflowList.length} workflow(s)`
  //     );
  //   } catch (error) {
  //     this.logger.error('Failed to list workflows', {
  //       insurerRegistryId,
  //       gProductId,
  //       error: error.message
  //     });

  //     if (error.name === 'RpcException') {
  //       throw error;
  //     }

  //     ResponseFactory.internalError(
  //       `Failed to list workflows: ${error.message}`
  //     );
  //   }
  // }

  /**
   * Cancel a running workflow
   */
  // async cancelWorkflow(
  //   workflowInstanceId: string,
  //   reason?: string
  // ): Promise<any> {
  //   try {
  //     if (!workflowInstanceId) {
  //       ResponseFactory.validationError(
  //         [{ code: 'WORKFLOW_INSTANCE_ID_REQUIRED', message: 'Workflow instance ID is required' }],
  //         'Invalid cancel request'
  //       );
  //     }

  //     const workflowInstance : any = await this.prisma.workflowInstance.findUnique({
  //       where: { id: workflowInstanceId },
  //       include: {
  //         status: true,
  //         stepInstances: { include: { status: true } }
  //       }
  //     });

  //     if (!workflowInstance) {
  //       ResponseFactory.notFound(
  //         `Workflow instance not found: ${workflowInstanceId}`
  //       );
  //     }

  //     const currentStatus = workflowInstance.status.keyName;
  //     if (!['running', 'pending', 'paused'].includes(currentStatus)) {
  //       ResponseFactory.conflict(
  //         `Cannot cancel workflow in status: ${currentStatus}`
  //       );
  //     }

  //     const cancelledStatus: any = await this.prisma.orchestKeyValueStore.findFirst({
  //       where: {
  //         keyName: 'cancelled',
  //         category: { categoryName: 'WorkflowStatus' },
  //         isActive: true,
  //         isDeleted: false
  //       }
  //     });

  //     if (!cancelledStatus) {
  //       ResponseFactory.internalError(
  //         'Workflow status "cancelled" not found in system'
  //       );
  //     }

  //     await this.prisma.workflowInstance.update({
  //       where: { id: workflowInstanceId },
  //       data: {
  //         workflowStatusId: cancelledStatus.id,
  //         errorMessage: reason || 'Workflow cancelled by user',
  //         completedAt: new Date()
  //       }
  //     });

  //     const runningStepStatus: any = await this.prisma.orchestKeyValueStore.findFirst({
  //       where: {
  //         keyName: 'running',
  //         category: { categoryName: 'WorkflowStepStatus' }
  //       }
  //     });

  //     const cancelledStepStatus: any = await this.prisma.orchestKeyValueStore.findFirst({
  //       where: {
  //         keyName: 'cancelled',
  //         category: { categoryName: 'WorkflowStepStatus' }
  //       }
  //     });

  //     if (runningStepStatus && cancelledStepStatus) {
  //       await this.prisma.workflowStepInstance.updateMany({
  //         where: {
  //           workflowInstanceId,
  //           stepStatusId: runningStepStatus.id
  //         },
  //         data: {
  //           stepStatusId: cancelledStepStatus.id,
  //           errorMessage: 'Cancelled due to workflow cancellation',
  //           completedAt: new Date()
  //         }
  //       });
  //     }

  //     this.logger.log('Workflow cancelled', { workflowInstanceId, reason });

  //     return ResponseFactory.success(
  //       { workflowInstanceId, status: 'cancelled', reason },
  //       'Workflow cancelled successfully'
  //     );
  //   } catch (error) {
  //     this.logger.error('Failed to cancel workflow', {
  //       workflowInstanceId,
  //       error: error.message
  //     });

  //     if (error.name === 'RpcException') {
  //       throw error;
  //     }

  //     ResponseFactory.internalError(
  //       `Failed to cancel workflow: ${error.message}`
  //     );
  //   }
  // }

  /**
   * Retry a failed workflow step
   */
  async retryWorkflowStep(
    workflowInstanceId: string,
    stepCode: string,
    inputData?: Record<string, any>
  ): Promise<any> {
    try {
      if (!workflowInstanceId || !stepCode) {
        ResponseFactory.validationError(
          [
            { code: 'WORKFLOW_INSTANCE_ID_REQUIRED', message: 'Workflow instance ID is required' },
            { code: 'STEP_CODE_REQUIRED', message: 'Step code is required' }
          ].filter((_, i) => (i === 0 && !workflowInstanceId) || (i === 1 && !stepCode)),
          'Invalid retry request'
        );
      }

      const workflowInstance : any = await this.prisma.workflowInstance.findUnique({
        where: { id: workflowInstanceId },
        include: {
          workflowDefinition: {
            include: {
              steps: {
                where: { stepCode, isActive: true, isDeleted: false },
                include: { stepType: true }
              }
            }
          },
          stepInstances: {
            where: { step: { stepCode } },
            include: { step: true}
          }
        }
      });

      if (!workflowInstance) {
        ResponseFactory.notFound(
          `Workflow instance not found: ${workflowInstanceId}`
        );
      }

      const step = workflowInstance.workflowDefinition.steps[0];
      if (!step) {
        ResponseFactory.notFound(`Step not found: ${stepCode}`);
      }

      const stepInstance: any = workflowInstance.stepInstances[0];
      if (!stepInstance) {
        ResponseFactory.notFound(`Step instance not found for: ${stepCode}`);
      }

      if (stepInstance.status.keyName !== 'failed') {
        ResponseFactory.conflict(
          `Cannot retry step in status: ${stepInstance.status.keyName}`
        );
      }

      const pendingStatus: any = await this.prisma.orchestKeyValueStore.findFirst({
        where: {
          keyName: 'pending',
          category: { categoryName: 'WorkflowStepStatus' }
        }
      });

      if (!pendingStatus) {
        ResponseFactory.internalError(
          'Step status "pending" not found in system'
        );
      }

      await this.prisma.workflowStepInstance.update({
        where: { id: stepInstance.id },
        data: {
          stepStatus: pendingStatus.id,
          errorMessage: null,
          retryCount: stepInstance.retryCount + 1,
          inputData: inputData || stepInstance.inputData
        }
      });

      const executionContext = {
        workflowInstanceId,
        insurerRegistryId: workflowInstance.iRegistryId,
        retryAttempt: stepInstance.retryCount + 1
      };

      const stepExecutor = this.workflowExecutor['stepExecutor'];
      const result: any = await stepExecutor.executeStep(
        stepInstance,
        step,
        inputData || stepInstance.inputData,
        executionContext
      );

      const statusKeyName = result.success ? 'completed' : 'failed';
      const status: any = await this.prisma.orchestKeyValueStore.findFirst({
        where: {
          keyName: statusKeyName,
          category: { categoryName: 'WorkflowStepStatus' }
        }
      });

      await this.prisma.workflowStepInstance.update({
        where: { id: stepInstance.id },
        data: {
          stepStatus: status.id,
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

      return ResponseFactory.success(
        {
          workflowInstanceId,
          stepCode,
          success: result.success,
          outputData: result.outputData,
          error: result.error,
          retryCount: stepInstance.retryCount + 1
        },
        result.success ? 'Step retry successful' : 'Step retry failed'
      );
    } catch (error) {
      this.logger.error('Failed to retry workflow step', {
        workflowInstanceId,
        stepCode,
        error: error.message
      });

      if (error.name === 'RpcException') {
        throw error;
      }

      ResponseFactory.internalError(
        `Failed to retry workflow step: ${error.message}`
      );
    }
  }

  /**
   * Load workflow definition with insurer-specific override if applicable
   */
  private async loadWorkflowDefinition(
    workflowCode: string,
    insurerRegistryId?: string
  ): Promise<any> {
    
    try {
      // Step 1: Load base workflow definition
      const baseWorkflow = await this.loadBaseWorkflowDefinition(workflowCode);
         
      // Step 2: If no insurerRegistryId, return base workflow
      if (!insurerRegistryId) {
        this.logger.debug('Using base workflow definition (no insurer override)');
        return baseWorkflow;
      }
       
      // Step 3: Load insurer-specific configurations
      const insurerConfigs = await this.loadInsurerWorkflowConfigs(
        baseWorkflow.id,
        insurerRegistryId
      );
      
      // Step 4: Apply insurer overrides to base workflow
      const overriddenWorkflow = this.applyInsurerOverrides(
        baseWorkflow,
        insurerConfigs
      );

      this.logger.debug('Applied insurer-specific overrides', {
        workflowCode,
        insurerRegistryId,
        overrideCount: insurerConfigs.length
      });

      return overriddenWorkflow;
    } catch (error) {
      this.logger.error('Failed to load workflow definition', {
        workflowCode,
        insurerRegistryId,
        error: error.message
      });

      if (error.name === 'RpcException') {
        throw error;
      }

      ResponseFactory.internalError(
        `Failed to load workflow definition: ${error.message}`
      );
    }
  }

  /**
   * Load base workflow definition from WorkflowDictionary
   */
  private async loadBaseWorkflowDefinition(workflowCode: string): Promise<any> {
    
    const workflow = await this.prisma.workflowDictionary.findFirst({
      where: {
        code: workflowCode,
        isActive: true,
        isDeleted: false
      },
      include: {
        steps: {
          where: { isActive: true, isDeleted: false },
          include: {
            stepType: true,
            dependencies: {
              where: { isActive: true, isDeleted: false },
              include: { dependencyType: true }
            }
          },
          orderBy: { stepOrder: 'asc' }
        },
        workflowCategory: true
      }
    });
    

    if (!workflow) {
      ResponseFactory.notFound(
        `Base workflow definition not found: ${workflowCode}`
      );
    }

    return workflow;
  }

  /**
   * Load insurer-specific workflow configurations
   */
  private async loadInsurerWorkflowConfigs(
    workflowId: string,
    insurerRegistryId: string
  ): Promise<any[]> {    
    
    const configs = await this.prisma.insurerWorkflowConfig.findMany({
      where: {
        workflowId,
        iRegistryId: insurerRegistryId,
        isActive: true,
        isDeleted: false
      },
      include: {
        workflowStep: true
      }
    });

    return configs;
  }

  /**
   * Apply insurer-specific overrides to base workflow
   */
  private applyInsurerOverrides(
    baseWorkflow: any,
    insurerConfigs: any[]
  ): any {
    // Deep clone base workflow to avoid mutation
    const overriddenWorkflow = JSON.parse(JSON.stringify(baseWorkflow));

    // Group configs by type
    const workflowLevelConfigs = insurerConfigs.filter(c => !c.workflowStepId);
    const stepLevelConfigs = insurerConfigs.filter(c => c.workflowStepId);

    // Apply workflow-level overrides
    workflowLevelConfigs.forEach(config => {
      this.applyConfigOverride(
        overriddenWorkflow,
        config.configType,
        config.configValue
      );
    });

    // Apply step-level overrides
    stepLevelConfigs.forEach(config => {
      const step = overriddenWorkflow.steps.find(
        s => s.id === config.workflowStepId
      );
      
      if (step) {
        this.applyConfigOverride(
          step,
          config.configType,
          config.configValue
        );
      } else {
        this.logger.warn('Step not found for config', {
          stepId: config.workflowStepId,
          configType: config.configType
        });
      }
    });

    return overriddenWorkflow;
  }

  /**
   * Apply a single config override to a target object
   */
  private applyConfigOverride(
    target: any,
    configType: string,
    configValue: any
  ): void {
    switch (configType) {
      case 'timeout':
        target.timeout = configValue;
        break;
      
      case 'retryPolicy':
        target.retryPolicy = configValue;
        break;
      
      case 'stepConfig':
        target.stepConfig = {
          ...target.stepConfig,
          ...configValue
        };
        break;
      
      case 'parameters':
        target.parameters = {
          ...target.parameters,
          ...configValue
        };
        break;
      
      case 'validation':
        target.validation = configValue;
        break;
      
      case 'transform':
        target.transform = configValue;
        break;
      
      case 'conditional':
        target.conditional = configValue;
        break;
      
      case 'customConfig':
        target.customConfig = {
          ...target.customConfig,
          ...configValue
        };
        break;
      
      default:
        // For any other config type, merge directly
        if (typeof configValue === 'object' && !Array.isArray(configValue)) {
          target[configType] = {
            ...target[configType],
            ...configValue
          };
        } else {
          target[configType] = configValue;
        }
        this.logger.debug('Applied custom config type', { configType });
    }
  }

  /**
   * Create workflow instance in database
   */
  private async createWorkflowInstance(
    workflowDictionaryId: string,
    insurerRegistryId: string,
    inputData: Record<string, any>,
    metadata?: Record<string, any>,
    entityTypeIdId?: string,
    entityId?: string
  ): Promise<any> {
    try {
      const runningStatus = await this.prisma.orchestKeyValueStore.findFirst({
        where: {
          keyName: 'running',
          category: { categoryName: 'WorkflowStatus' },
          isActive: true,
          isDeleted: false
        }
      });

      if (!runningStatus) {
        ResponseFactory.internalError(
          'Workflow status "running" not found in key-value store'
        );
      }

      const instance = await this.prisma.workflowInstance.create({
        data: {
          workflowDictionaryId,
          iRegistryId: insurerRegistryId,
          workflowStatus: "running",
          contextData: { ...inputData, metadata },
          entityTypeId: entityTypeIdId,
          entityId: entityId,
          startedAt: new Date()
        }
      });

      return instance;
    } catch (error) {
      this.logger.error('Failed to create workflow instance', {
        workflowDictionaryId,
        error: error.message
      });

      ResponseFactory.internalError(
        `Failed to create workflow instance: ${error.message}`
      );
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
          category: { categoryName: 'WorkflowStatus' },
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
          workflowStatus: "completed",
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
      // Don't throw here as this is a cleanup operation
    }
  }
}