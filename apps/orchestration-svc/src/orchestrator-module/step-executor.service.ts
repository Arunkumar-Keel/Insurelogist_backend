import { Injectable, Logger } from '@nestjs/common';
import { ApiCallHandler } from '../handlers/api-call-handler/services/api-call-handler.service';

@Injectable()
export class StepExecutorService {
  private readonly logger = new Logger(StepExecutorService.name);

  constructor(
    private readonly apiCallHandler: ApiCallHandler
  ) {}

  /**
   * Execute a single workflow step
   */
  async executeStep(
    stepInstance: any,
    step: any,
    inputData: Record<string, any>
  ) {
    try {
      this.logger.log(`Executing step: ${step.step_code}`, {
        stepInstanceId: stepInstance.id,
        stepType: step.step_type?.key_name
      });

      // Parse step config
      const config = step.config ? JSON.parse(step.config) : {};

      // Route to appropriate handler based on step type
      const stepType = step.step_type?.key_name;

      switch (stepType) {
        case 'api_call':
          return await this.executeApiCallStep(stepInstance, step, inputData, config);

        case 'form':
          return await this.executeValidationStep(inputData, config);

        case 'decision':
          return await this.executeDatabaseStep(inputData, config);

        case 'approval':
          return await this.executeCalculationStep(inputData, config);

        default:
          throw new Error(`Unsupported step type: ${stepType}`);
      }

    } catch (error) {
      this.logger.error(`Step execution failed: ${step.step_code}`, {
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
    inputData: Record<string, any>,
    config: any
  ) {
    try {
      // Call API handler
      const result = await this.apiCallHandler.execute(
        stepInstance,
        step,
        inputData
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
   * Execute validation step
   */
  private async executeValidationStep(
    inputData: Record<string, any>,
    config: any
  ) {
    // Implement validation logic
    this.logger.debug('Executing validation step');

    // Example: validate required fields
    const requiredFields = config.requiredFields || [];
    
    for (const field of requiredFields) {
      if (!inputData[field]) {
        return {
          success: false,
          outputData: null,
          error: {
            code: 'VALIDATION_ERROR',
            message: `Required field missing: ${field}`
          }
        };
      }
    }

    return {
      success: true,
      outputData: inputData,
      error: null
    };
  }

  /**
   * Execute database step
   */
  private async executeDatabaseStep(
    inputData: Record<string, any>,
    config: any
  ) {
    // Implement database operation logic
    this.logger.debug('Executing database step');

    // This would save data to database
    // For now, just return success
    return {
      success: true,
      outputData: inputData,
      error: null
    };
  }

  /**
   * Execute calculation step
   */
  private async executeCalculationStep(
    inputData: Record<string, any>,
    config: any
  ) {
    // Implement calculation logic
    this.logger.debug('Executing calculation step');

    // Example: calculate premium
    const calculatedData = {
      ...inputData,
      calculatedPremium: inputData.basePremium * 1.18 // Add 18% GST
    };

    return {
      success: true,
      outputData: calculatedData,
      error: null
    };
  }
}