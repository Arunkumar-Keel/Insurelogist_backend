import { Injectable, Logger } from '@nestjs/common';
import { ApiCallHandler } from '../handlers/api-call-handler/api-call-handler.service';

@Injectable()
export class StepExecutorService {
  private readonly logger = new Logger(StepExecutorService.name);

  constructor(
    private readonly apiCallHandler: ApiCallHandler
  ) {}

  
   // Execute a single workflow step
  async executeStep(
    stepInstance: any,
    step: any,
    workFlowInPut: Record<string, any>,
    executionContext: Record<string, any>
  ) {

    console.log('stepstepstepstep:', step , 'stepInstance:', stepInstance ,'executionContextexecutionContext:', executionContext);
    
    try {
      this.logger.log(`Executing step: ${step.stepCode}`, {
        stepInstanceId: stepInstance.id,
        stepType: step.stepType?.code
      });      
         console.log('stepstep in stepstep', step);
         
      // Parse step config (stored as JSON in database)
      const config = typeof step.config === 'string' 
        ? JSON.parse(step.config) 
        : step.config || {};

        console.log('configconfig',config);
        
      
      // Route to appropriate handler based on step type
      const stepType = step.stepType?.code;
      console.log('stepTypestepTypestepType', stepType);

      switch (stepType) {
        case 'API_CALL':
          return await this.executeApiCallStep(
            stepInstance,
            step,
            workFlowInPut,
            config,
            executionContext
          );

        case 'FORM':
          return await this.executeFormStep(workFlowInPut, config);

        case 'DECISION':
          return await this.executeDecisionStep(workFlowInPut, config, executionContext);

        case 'approval':
          return await this.executeApprovalStep(workFlowInPut, config);

        case 'webhook':
          return await this.executeWebhookStep(workFlowInPut, config);

        default:
          throw new Error(`Unsupported step type: ${stepType}`);
      }

    } catch (error) {
      this.logger.error(`Step execution failed: ${step.stepCode}`, {
        stepInstanceId: stepInstance.id,
        error: error.message,
        stack: error.stack
      });

      return {
        success: false,
        outputData: null,
        error: {
          code: 'STEP_EXECUTION_ERROR',
          message: error.message
        }
      };
    }
  }

  /**
   * Execute API call step
   */
  private async executeApiCallStep(
    stepInstance: any,
    step: any,
    workFlowInPut: Record<string, any>,
    config: any,
    executionContext: Record<string, any>
  ) {
    console.log('stepInstancestepInstance', stepInstance);
    
    try {
      this.logger.debug('Executing API call step', {
        stepCode: step.stepCode,
        operationCode: config.operationCode
      });

      // Call API handler with complete context
      const result = await this.apiCallHandler.execute(
        stepInstance,
        {
          ...step,
          config: {
            ...config,
            executionContext // Pass execution context for advanced use cases
          }
        },
        workFlowInPut
      );

      return result;

    } catch (error) {
      return {
        success: false,
        outputData: null,
        error: {
          code: 'API_CALL_ERROR',
          message: error.message
        }
      };
    }
  }

  /**
   * Execute form/validation step
   */
  private async executeFormStep(
    workFlowInPut: Record<string, any>,
    config: any
  ) {
    this.logger.debug('Executing form validation step');

    const requiredFields = config.requiredFields || [];
    const missingFields: string[] = [];
    
    for (const field of requiredFields) {
      if (!workFlowInPut[field]) {
        missingFields.push(field);
      }
    }

    if (missingFields.length > 0) {
      return {
        success: false,
        outputData: null,
        error: {
          code: 'VALIDATION_ERROR',
          message: `Required fields missing: ${missingFields.join(', ')}`
        }
      };
    }

    return {
      success: true,
      outputData: workFlowInPut,
      error: null
    };
  }

  /**
   * Execute decision step (conditional logic)
   */
  private async executeDecisionStep(
    workFlowInPut: Record<string, any>,
    config: any,
    executionContext: Record<string, any>
  ) {
    this.logger.debug('Executing decision step');

    // Simple decision logic based on config
    const condition = config.condition || 'true';
    
    try {
      // Evaluate condition (you can use a safer evaluation library in production)
      const result = this.evaluateCondition(condition, {
        ...workFlowInPut,
        ...executionContext
      });

      return {
        success: true,
        outputData: {
          ...workFlowInPut,
          decisionResult: result
        },
        error: null
      };
    } catch (error) {
      return {
        success: false,
        outputData: null,
        error: {
          code: 'DECISION_ERROR',
          message: error.message
        }
      };
    }
  }

  /**
   * Execute approval step
   */
  private async executeApprovalStep(
    workFlowInPut: Record<string, any>,
    config: any
  ) {
    this.logger.debug('Executing approval step');

    // In a real system, this would trigger an approval workflow
    // For now, auto-approve based on config
    const autoApprove = config.autoApprove || false;

    if (autoApprove) {
      return {
        success: true,
        outputData: {
          ...workFlowInPut,
          approvalStatus: 'approved'
        },
        error: null
      };
    }

    // Otherwise, mark as pending approval
    return {
      success: false,
      outputData: null,
      error: {
        code: 'APPROVAL_PENDING',
        message: 'Manual approval required'
      }
    };
  }

  /**
   * Execute webhook step
   */
  private async executeWebhookStep(
    workFlowInPut: Record<string, any>,
    config: any
  ) {
    this.logger.debug('Executing webhook step');

    // In a real system, this would send a webhook and wait for response
    // For now, just return success
    return {
      success: true,
      outputData: {
        ...workFlowInPut,
        webhookSent: true
      },
      error: null
    };
  }

  /**
   * Evaluate condition expression
   * IMPORTANT: In production, use a safe expression evaluator library
   */
  private evaluateCondition(
    condition: string,
    context: Record<string, any>
  ): boolean {
    // Simple string replacement for basic conditions
    // Example: "premium > 1000" or "status === 'approved'"
    
    try {
      // Replace context variables
      let evaluableCondition = condition;
      for (const [key, value] of Object.entries(context)) {
        const regex = new RegExp(`\\b${key}\\b`, 'g');
        evaluableCondition = evaluableCondition.replace(
          regex,
          JSON.stringify(value)
        );
      }

      // WARNING: eval is dangerous - use a proper expression evaluator in production
      // Consider libraries like: expr-eval, jexl, or jsonlogic
      return new Function(`return ${evaluableCondition}`)();
    } catch (error) {
      this.logger.error('Failed to evaluate condition', {
        condition,
        error: error.message
      });
      return false;
    }
  }
}