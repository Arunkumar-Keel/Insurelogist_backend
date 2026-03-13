import { Injectable, Logger } from '@nestjs/common';
import { ApiCallHandler } from '../handlers/api-call-handler/api-call-handler.service';
import { VaahanFetchHandler } from '../handlers/vaahan-fetch-handler/vaahan.handler';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class StepExecutorService {
  private readonly logger = new Logger(StepExecutorService.name);

  constructor(
    private readonly apiCallHandler: ApiCallHandler,
    private readonly vaahanFetchHandler: VaahanFetchHandler,
    private readonly prisma: PrismaService,
    
  ) { }

  private async markStepInstanceSkipped(stepInstanceId: string) {
    // Replace this with your ORM/Sequelize/TypeORM update
    // Example using Sequelize:
    // await StepInstance.update({ status: 'skipped' }, { where: { id: stepInstanceId } });

    this.logger.debug(`Step instance ${stepInstanceId} marked as skipped`);
  }
// ─── Add this method to StepExecutorService ───────────────────────────────────
async computeOverallIdvRange(workflowInstanceId: string): Promise<{
  overallLowerIdv: number | null;
  overallHigherIdv: number | null;
  insurerIdvs: Array<{
    stepCode: string;
    recommendedIdv: number | null;
    lowerIdv: number | null;
    higherIdv: number | null;
  }>;
}> {
  // Fetch all completed IDV_CALC step instances for this workflow
  const idvStepInstances = await this.prisma.workflowStepInstance.findMany({
    where: {
      workflowInstanceId,
      stepStatus: 'completed',
      isDeleted: false,
      step: {
        stepType: {
          code: 'IDV_CALC',
        },
      },
    },
    include: {
      step: {
        select: { stepCode: true },
      },
    },
  });

  console.log('IDV_CALC step instances found:', idvStepInstances.length);

  if (idvStepInstances.length === 0) {
    return {
      overallLowerIdv:  null,
      overallHigherIdv: null,
      insurerIdvs:      [],
    };
  }

  const insurerIdvs = idvStepInstances.map((si: any) => {
    const output       = si.outputData ?? {};
    const recommendedIdv = Number(output.recommendedIdv ?? output.RecommendedIDV ?? 0) || null;
    const lowerIdv     = Number(output.lowerIdv  ?? output.LowerIDV  ?? 0) || null;
    const higherIdv    = Number(output.higherIdv ?? output.HigherIDV ?? 0) || null;

    console.log(`Step ${si.step?.stepCode} IDV:`, { recommendedIdv, lowerIdv, higherIdv });

    return {
      stepCode:     si.step?.stepCode ?? 'UNKNOWN',
      recommendedIdv,
      lowerIdv,
      higherIdv,
    };
  });

  // Overall lower = min of all lowerIdvs (smallest lower bound)
  const validLowers  = insurerIdvs.map(i => i.lowerIdv).filter((v): v is number => v != null && v > 0);
  const validHighers = insurerIdvs.map(i => i.higherIdv).filter((v): v is number => v != null && v > 0);

  const overallLowerIdv  = validLowers.length  > 0 ? Math.min(...validLowers)  : null;
  const overallHigherIdv = validHighers.length > 0 ? Math.max(...validHighers) : null;

  console.log('Overall IDV range:', { overallLowerIdv, overallHigherIdv, insurerIdvs });

  return { overallLowerIdv, overallHigherIdv, insurerIdvs };
}
  // Execute a single workflow step
  async executeStep(
    stepInstance: any,
    step: any,
    workFlowInPut: Record<string, any>,
    executionContext: Record<string, any>
  ) {

    try {
      this.logger.log(`Executing step: ${step.stepCode}`, {
        stepInstanceId: stepInstance.id,
        stepType: step.stepType?.code
      });
      // console.log('stepstep in stepstep', step);

      // Parse step config (stored as JSON in database)
      const config = typeof step.config === 'string'
        ? JSON.parse(step.config)
        : step.config || {};



      // Route to appropriate handler based on step type
      const stepType = step.stepType?.code;
      // console.log('stepTypestepTypestepType', stepType);
      if (stepType === 'RC_VAAHAN_FETCH') {
        const vehicleNo = workFlowInPut.registrationNo || workFlowInPut.vehicleNo;

        if (!vehicleNo) {
          this.logger.log(
            `Skipping RC_VAAHAN_FETCH step because no vehicle number provided`,
            { stepInstanceId: stepInstance.id }
          );

          // Mark the step instance as skipped in DB
          await this.markStepInstanceSkipped(stepInstance.id);

          return {
            success: true,
            outputData: null,
            skipped: true,
          };
        }

        // Only execute if vehicleNo exists
        return await this.executeRcVaahanFetchStep(
          stepInstance,
          step,
          workFlowInPut,
          executionContext
        );
      }
      console.log(stepType,"stepType")
 if (stepType === 'IDV_CALC') {
        return await this.executeIdvCalcStep(
          stepInstance, step, workFlowInPut, config, executionContext,
        );
      }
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
        // case 'RC_VAAHAN_FETCH':
        //   return await this.executeRcVaahanFetchStep(
        //     stepInstance,
        //     step,
        //     workFlowInPut,
        //     executionContext
        //   );
        //      case 'RC_VAAHAN_FETCH':
        // // Check if vehicleNo is present in workFlowInPut
        // const vehicleNo =
        //   workFlowInPut.registrationNo || workFlowInPut.vehicleNo;

        // if (!vehicleNo) {
        //   this.logger.log(
        //     `Skipping RC_VAAHAN_FETCH step because no vehicle number provided`,
        //     { stepInstanceId: stepInstance.id }
        //   );
        //   return {
        //     success: true, // mark as success since skipping is intentional
        //     outputData: null,
        //     skipped: true // optional flag to track skipped steps
        //   };
        // }

        // return await this.executeRcVaahanFetchStep(
        //   stepInstance,
        //   step,
        //   workFlowInPut,
        //   executionContext
        // );
        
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
  
private async executeIdvCalcStep(
    stepInstance: any,
    step: any,
    workFlowInPut: Record<string, any>,
    config: any,
    executionContext: Record<string, any>,
  ) {
    try {
      this.logger.debug(`Executing IDV_CALC step: ${step.stepCode}`);

      // IDV_CALC is an API_CALL under the hood
      const result = await this.apiCallHandler.execute(
        stepInstance,
        {
          ...step,
          config: { ...config, executionContext },
        },
        workFlowInPut,
      );

      if (!result.success) {
        this.logger.warn(`IDV_CALC step failed: ${step.stepCode}`, {
          error: result.error,
        });
        return result;
      }

      // ── Extract IDV fields from outputData ───────────────────────────────────
      const output       = result.outputData ?? {};
      const recommendedIdv = Number(
        output.recommendedIdv ?? output.RecommendedIDV ?? output.idv ?? 0
      ) || null;
      const lowerIdv     = Number(
        output.lowerIdv  ?? output.LowerIDV  ?? output.minIdv ?? 0
      ) || null;
      const higherIdv    = Number(
        output.higherIdv ?? output.HigherIDV ?? output.maxIdv ?? 0
      ) || null;

      this.logger.log(`IDV_CALC result for ${step.stepCode}`, {
        recommendedIdv, lowerIdv, higherIdv,
      });

      // ── Enrich outputData with normalised IDV fields ─────────────────────────
      const enrichedOutput = {
        ...output,
        recommendedIdv,
        lowerIdv,
        higherIdv,
      };

      // ── Store per-insurer IDV in executionContext so quote steps can read it ──
      // Key format: insurerIdv_<gInsurerId> (if available) or stepCode
      const gInsurerId = workFlowInPut?.gInsurerId
        ?? executionContext?.gInsurerId
        ?? step.iRegistryId
        ?? null;

      if (gInsurerId) {
        executionContext[`insurerIdv_${gInsurerId}`] = {
          recommendedIdv, lowerIdv, higherIdv,
        };
      }
      executionContext[`idvCalc_${step.stepCode}`] = {
        recommendedIdv, lowerIdv, higherIdv,
      };

      this.logger.debug(`Stored IDV in executionContext`, {
        key: gInsurerId ? `insurerIdv_${gInsurerId}` : `idvCalc_${step.stepCode}`,
        recommendedIdv, lowerIdv, higherIdv,
      });

      return {
        ...result,
        outputData: enrichedOutput,
      };
    } catch (error) {
      this.logger.error(`IDV_CALC step failed: ${step.stepCode}`, {
        error: error.message,
      });
      return {
        success: false,
        outputData: null,
        error: { code: 'IDV_CALC_ERROR', message: error.message },
      };
    }
  }
  private async executeRcVaahanFetchStep(
    stepInstance: any,
    step: any,
    workFlowInput: Record<string, any>,
    executionContext: Record<string, any>
  ) {
    //   console.log(stepInstance,"stepInstancestepInstance")
    // console.log(step,"stepstepstepstepstepstepstep")

    // console.log(workFlowInput,"workFlowInput")
    // console.log(executionContext,"executionContext");

    try {
      const workflowInstanceId =
        executionContext.workflowInstanceId
      const workflowDictionaryId =
        step.workflowDictionaryId ||
        step.workflow_dictionary_id;

      const vehicleNo =
        workFlowInput.registrationNo ||
        workFlowInput.vehicleNo ||
        workFlowInput.registrationNo ||
        workFlowInput.vehicleNo;
      if (!workflowInstanceId || !workflowDictionaryId || !vehicleNo) {
        throw new Error(
          'Missing workflowInstanceId, workflowDictionaryId or vehicleNo'
        );
      }

      const result = await this.vaahanFetchHandler.handleWorkstep({
        workflowInstanceId,
        workflowDictionaryId,
        vehicleNo,
      });
      

      return {
        success: true,
        outputData: result,
      };
    } catch (error) {
      return {
        success: false,
        outputData: null,
        error: {
          code: 'RC_VAAHAN_FETCH_ERROR',
          message: error.message,
        },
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
    console.log(executionContext, "executionContext")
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