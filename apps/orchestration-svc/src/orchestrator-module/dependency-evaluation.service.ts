import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface DependencyEvaluationResult {
  canExecute: boolean;
  reason?: string;
  failedDependencies?: Array<{
    dependsOnStepCode: string;
    dependencyType: string;
    currentStatus: string;
    requiredStatus?: string;
    conditionResult?: boolean;
  }>;
}

@Injectable()
export class DependencyEvaluationService {
  private readonly logger = new Logger(DependencyEvaluationService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Evaluate all dependencies for a step
   */
  async evaluateStepDependencies(
    step: any,
    workflowInstanceId: string,
    executionContext: Record<string, any>
  ): Promise<DependencyEvaluationResult> {
    // No dependencies = can execute
    if (!step.dependencies || step.dependencies.length === 0) {
      this.logger.debug('No dependencies for step', { stepCode: step.stepCode });
      return { canExecute: true };
    }

    this.logger.debug('Evaluating dependencies', {
      stepCode: step.stepCode,
      dependencyCount: step.dependencies.length
    });

    const failedDependencies: any[] = [];

    for (const dependency of step.dependencies) {
      const result = await this.evaluateSingleDependency(
        dependency,
        workflowInstanceId,
        executionContext
      );

      if (!result.satisfied) {
        failedDependencies.push(result.details);
      }
    }

    if (failedDependencies.length > 0) {
      this.logger.warn('Dependencies not satisfied', {
        stepCode: step.stepCode,
        failedCount: failedDependencies.length,
        failures: failedDependencies
      });

      return {
        canExecute: false,
        reason: `${failedDependencies.length} dependency/dependencies not satisfied`,
        failedDependencies
      };
    }

    this.logger.debug('All dependencies satisfied', { stepCode: step.stepCode });

    return { canExecute: true };
  }

  /**
   * Evaluate a single dependency
   */
  private async evaluateSingleDependency(
    dependency: any,
    workflowInstanceId: string,
    executionContext: Record<string, any>
  ): Promise<{
    satisfied: boolean;
    details: any;
  }> {
    
    // Find the dependent step instance
    const dependentStepInstance = await this.prisma.workflowStepInstance.findFirst({
      where: {
        workflowInstanceId,
        workflowStepId: dependency.dependsOnStepId,
        isDeleted: false
      },
      include: {
        step: {
          select: {
            stepCode: true,
            stepName: true
          }
        }
      }
    });

    if (!dependentStepInstance) {
      this.logger.error('Dependent step instance not found', {
        dependsOnStepId: dependency.dependsOnStepId,
        workflowInstanceId
      });

      return {
        satisfied: false,
        details: {
          dependsOnStepCode: 'UNKNOWN',
          dependencyType: dependency.dependencyType?.keyName || 'UNKNOWN',
          currentStatus: 'NOT_FOUND',
          reason: 'Dependent step instance does not exist'
        }
      };
    }

    const dependencyType = dependency.dependencyType?.keyName?.toLowerCase() || 'prerequisite';
    const dependentStepCode = dependentStepInstance.step?.stepCode || 'UNKNOWN';

    this.logger.debug('Evaluating dependency', {
      dependsOnStepCode: dependentStepCode,
      dependencyType,
      currentStatus: dependentStepInstance.stepStatus
    });

    switch (dependencyType) {
      case 'prerequisite':
        return this.evaluatePrerequisite(dependentStepInstance, dependentStepCode, dependencyType);

      case 'conditional':
        return this.evaluateConditional(
          dependency,
          dependentStepInstance,
          executionContext,
          dependentStepCode,
          dependencyType
        );

      case 'optional':
        // Optional dependencies are always satisfied
        return {
          satisfied: true,
          details: {
            dependsOnStepCode: dependentStepCode,
            dependencyType,
            currentStatus: dependentStepInstance.stepStatus,
            reason: 'Optional dependency - always satisfied'
          }
        };

      case 'parallel':
        // For parallel execution - just check if started
        return this.evaluateParallel(dependentStepInstance, dependentStepCode, dependencyType);

      default:
        // Unknown dependency type - treat as prerequisite
        this.logger.warn('Unknown dependency type, treating as prerequisite', {
          dependencyType
        });
        return this.evaluatePrerequisite(dependentStepInstance, dependentStepCode, dependencyType);
    }
  }

  /**
   * Evaluate prerequisite dependency - dependent step must be completed
   */
  private evaluatePrerequisite(
    dependentStepInstance: any,
    dependentStepCode: string,
    dependencyType: string
  ): { satisfied: boolean; details: any } {
    const isCompleted = dependentStepInstance.stepStatus === 'completed';

    return {
      satisfied: isCompleted,
      details: {
        dependsOnStepCode: dependentStepCode,
        dependencyType,
        currentStatus: dependentStepInstance.stepStatus,
        requiredStatus: 'completed',
        reason: isCompleted
          ? 'Prerequisite satisfied'
          : `Prerequisite not satisfied - status is ${dependentStepInstance.stepStatus}, required: completed`
      }
    };
  }

  /**
   * Evaluate conditional dependency - dependent step must be completed AND condition must be true
   */
  private evaluateConditional(
    dependency: any,
    dependentStepInstance: any,
    executionContext: Record<string, any>,
    dependentStepCode: string,
    dependencyType: string
  ): { satisfied: boolean; details: any } {
    // First check if step is completed
    if (dependentStepInstance.stepStatus !== 'completed') {
      return {
        satisfied: false,
        details: {
          dependsOnStepCode: dependentStepCode,
          dependencyType,
          currentStatus: dependentStepInstance.stepStatus,
          requiredStatus: 'completed',
          reason: `Conditional dependency: step not completed (status: ${dependentStepInstance.stepStatus})`
        }
      };
    }

    // If no condition expression, treat as prerequisite
    if (!dependency.conditionExpression) {
      this.logger.warn('Conditional dependency without expression, treating as prerequisite', {
        dependsOnStepCode: dependentStepCode
      });

      return {
        satisfied: true,
        details: {
          dependsOnStepCode: dependentStepCode,
          dependencyType,
          currentStatus: 'completed',
          reason: 'No condition expression - treating as prerequisite'
        }
      };
    }

    // Evaluate condition
    const conditionResult = this.evaluateConditionExpression(
      dependency.conditionExpression,
      {
        ...executionContext,
        [dependentStepCode]: dependentStepInstance.outputData
      }
    );

    return {
      satisfied: conditionResult,
      details: {
        dependsOnStepCode: dependentStepCode,
        dependencyType,
        currentStatus: 'completed',
        conditionExpression: dependency.conditionExpression,
        conditionResult,
        reason: conditionResult
          ? 'Condition satisfied'
          : `Condition not satisfied: ${dependency.conditionExpression}`
      }
    };
  }

  /**
   * Evaluate parallel dependency - dependent step must have started
   */
  private evaluateParallel(
    dependentStepInstance: any,
    dependentStepCode: string,
    dependencyType: string
  ): { satisfied: boolean; details: any } {
    const hasStarted = !!dependentStepInstance.startedAt;

    return {
      satisfied: hasStarted,
      details: {
        dependsOnStepCode: dependentStepCode,
        dependencyType,
        currentStatus: dependentStepInstance.stepStatus,
        reason: hasStarted
          ? 'Parallel dependency satisfied - step has started'
          : 'Parallel dependency not satisfied - step has not started'
      }
    };
  }

  /**
   * Evaluate condition expression
   * Supports: status===approved, premium > 1000, status==="approved" && premium > 1000, etc.
   */
  private evaluateConditionExpression(
    expression: string,
    context: Record<string, any>
  ): boolean {
    try {
      this.logger.debug('Evaluating condition expression', {
        expression,
        contextKeys: Object.keys(context)
      });

      // Replace context variables with their actual values
      let evaluableExpression = expression;

      // Sort keys by length (longest first) to avoid partial replacements
      const sortedKeys = Object.keys(context).sort((a, b) => b.length - a.length);

      for (const key of sortedKeys) {
        const value = context[key];
        const regex = new RegExp(`\\b${this.escapeRegex(key)}\\b`, 'g');

        // Handle different value types
        let replacement: string;
        if (typeof value === 'string') {
          replacement = `"${value}"`;
        } else if (typeof value === 'object' && value !== null) {
          replacement = JSON.stringify(value);
        } else {
          replacement = String(value);
        }

        evaluableExpression = evaluableExpression.replace(regex, replacement);
      }

      this.logger.debug('Evaluating transformed expression', {
        original: expression,
        transformed: evaluableExpression
      });

      // Use safer evaluation
      const result = this.safeEvaluate(evaluableExpression);

      this.logger.debug('Condition evaluation result', {
        expression,
        result
      });

      return Boolean(result);
    } catch (error) {
      this.logger.error('Failed to evaluate condition expression', {
        expression,
        error: error.message,
        stack: error.stack
      });

      // Fail safe - return false on evaluation error
      return false;
    }
  }

  /**
   * Safely evaluate expression
   * In production, consider using a library like: expr-eval, jexl, or json-logic-js
   */
  private safeEvaluate(expression: string): any {
    // Whitelist allowed operators and functions
    const allowedPattern = /^[\w\s"'.,><=!&|()[\]{}+-/*%]+$/;

    if (!allowedPattern.test(expression)) {
      throw new Error('Expression contains disallowed characters');
    }

    // Use Function constructor (safer than eval)
    // Still not 100% safe - consider using a proper expression library
    try {
      return new Function(`"use strict"; return (${expression})`)();
    } catch (error) {
      this.logger.error('Expression evaluation failed', {
        expression,
        error: error.message
      });
      return false;
    }
  }

  /**
   * Escape special regex characters
   */
  private escapeRegex(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}