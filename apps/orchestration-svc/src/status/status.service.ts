import { ResponseFactory } from '@app/shared';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { Logger } from 'pino';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import { resolveNextAction } from '@app/shared/utils/resolve-next-action';
import { WorkflowCancel, WorkflowComplete, WorkflowPause, WorkflowResume } from './dto/workflow-pause.dto';

@Injectable()
export class StatusService {
  private readonly repo: RepositoryService;
  constructor(private readonly prisma: PrismaService,
    private readonly auditHelper: AuditPublisher,
    @Inject('LOGGER') private readonly logger: Logger,
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async getStatus(instanceId: string, meta: any) {
    try {
      const instance = await this.repo.findActiveById<any>(
        'workflowInstance',
        instanceId
      );

      if (!instance) {
        this.logger.warn({ instanceId, meta }, 'Workflow instance not found');


        return ResponseFactory.notFound('Workflow instance not found');
      }

      const workflowDictionary = await this.repo.findActiveById<any>(
        'workflowDictionary',
        instance.workflowDictionaryId,
        { code: true }
      );

      const workflowStatus = instance?.workflowStatus;

      const steps = await this.repo.findAll<any>(
        'workflowStep',
        {
          where: { workflowDictionaryId: instance.workflowDictionaryId, isDeleted: false },
          select: { id: true, stepCode: true, stepName: true, stepOrder: true },
          orderBy: { stepOrder: 'asc' },
        }
      );

      let currentStepInstance = await this.repo.findFirst<any>(
        'workflowStepInstance',
        {
          workflowInstanceId: instanceId,
          stepStatus: 'running',
          isDeleted: false,
        },
        {
          step: { select: { id: true, stepCode: true, stepName: true, stepOrder: true } },
          stepStatus: true,
        }
      );

      if (!currentStepInstance) {
        [currentStepInstance] = await this.repo.findAll<any>(
          'workflowStepInstance',
          {
            where: {
              workflowInstanceId: instanceId,
              stepStatus: 'completed',
              isDeleted: false,
            },
            orderBy: { step: { stepOrder: 'desc' } },
            take: 1,
            include: {
              step: { select: { id: true, stepCode: true, stepName: true, stepOrder: true } },
            },
          }
        );
      }

      const currentStep = currentStepInstance?.step ?? null;

      const upcomingStep = currentStep
        ? steps.find((s) => s.stepOrder === currentStep.stepOrder + 1) ?? null
        : null;

      const completedSteps = currentStep && currentStep.stepOrder > 1
        ? currentStep.stepOrder - 1
        : 0;

      const totalSteps = steps.length;
      const completionPercentage =
        totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

      const now = new Date();
      const elapsedMs = instance.startedAt
        ? now.getTime() - new Date(instance.startedAt).getTime()
        : 0;

      const avgStepTimeMs = completedSteps > 0 ? elapsedMs / completedSteps : 0;
      const remainingSteps = Math.max(totalSteps - completedSteps, 0);
      const estimatedRemainingMs = completedSteps > 0 ? avgStepTimeMs * remainingSteps : 0;

      const nextAction = resolveNextAction(workflowStatus ?? null, currentStep, upcomingStep);

      const result = {
        workflowInstanceId: instanceId,
        workflowCode: workflowDictionary?.code ?? null,
        workflowStatus: workflowStatus ?? null,
        workflowStatusCode: workflowStatus?.code ?? null,
        currentStepCode: currentStep?.stepCode ?? null,
        currentStepOrder: currentStep?.stepOrder ?? null,
        currentStepStatus: currentStepInstance?.stepStatus ?? null,
        completionPercentage,
        elapsedTime: elapsedMs,
        estimatedTime: estimatedRemainingMs,
        currentStep: currentStep
          ? {
            stepCode: currentStep.stepCode,
            stepName: currentStep.stepName,
            stepOrder: currentStep.stepOrder,
            stepStatus: currentStepInstance?.stepStatus ?? null,
          }
          : null,
        nextAction,
        totalSteps,
        steps,
        errors: instance.errorMessage ?? null,
      };

      this.logger.info({ instanceId, result }, 'Workflow status retrieved successfully');

      await this.auditHelper
        .log({
          entityId: instanceId,
          actionDesc: 'VIEW',
          sourceService: 'orchestration-service',
          severity: 'INFO',
          fullAfterData: result,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }),
        );

      return result;
    } catch (error) {
      this.logger.error({ instanceId, err: error }, 'getStatus failed');

      await this.auditHelper
        .log({
          actionDesc: 'VIEW',
          sourceService: 'orchestration-service',
          severity: 'ERROR',
          metadata: { error: error.message, stack: error.stack, instanceId },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }),
        );

      throw error;
    }
  }



  async getCurrentStep(instanceId: string, meta: any) {
    try {
      const instance = await this.repo.findActiveById<any>(
        'workflowInstance',
        instanceId
      );

      if (!instance) {
        this.logger.warn({ instanceId, meta }, 'Workflow instance not found');
        return ResponseFactory.notFound('Workflow instance not found');
      }

      const steps = await this.repo.findAll<any>(
        'workflowStep',
        {
          where: { workflowDictionaryId: instance.workflowDictionaryId, isDeleted: false },
          select: { id: true, stepCode: true, stepName: true, stepOrder: true, config: true },
          orderBy: { stepOrder: 'asc' },
        }
      );

      // Get the step instance that is currently running
      let currentStepInstance = await this.repo.findFirst<any>(
        'workflowStepInstance',
        {
          workflowInstanceId: instanceId,
          stepStatus: 'running',
          isDeleted: false,
        },
        {
          step: {
            select: {
              stepCode: true,
              stepName: true,
              stepOrder: true,
              config: true,
            },
          },
        }
      );

      if (!currentStepInstance) {
        this.logger.info({ instanceId }, 'No running or completed steps found');
        return null;
      }


      const currentStep = currentStepInstance?.step ?? null;

      // Timing calculations
      const completedSteps = currentStep ? currentStep.stepOrder - 1 : 0;
      const totalSteps = steps.length;
      const now = new Date();
      const elapsedMs = instance.startedAt
        ? now.getTime() - new Date(instance.startedAt).getTime()
        : 0;
      const avgStepTimeMs = completedSteps > 0 ? elapsedMs / completedSteps : 0;
      const remainingSteps = Math.max(totalSteps - completedSteps, 0);
      const estimatedRemainingMs = completedSteps > 0 ? avgStepTimeMs * remainingSteps : 0;

      // Parse inputData if string
      const inputData =
        currentStepInstance?.inputData && typeof currentStepInstance.inputData === 'string'
          ? JSON.parse(currentStepInstance.inputData)
          : currentStepInstance?.inputData;

      const result = {
        workflowInstanceId: instanceId,
        Step: currentStep
          ? {
            stepCode: currentStep.stepCode,
            stepName: currentStep.stepName,
            stepOrder: currentStep.stepOrder,
            config: currentStep.config,
            stepStatus: currentStepInstance?.stepStatus ?? null,
            elapsedTime: elapsedMs,
            estimatedTime: estimatedRemainingMs,
            inputData,
            retryCount: currentStepInstance?.retryCount ?? 0,
          }
          : null,
        totalSteps,
        steps,
      };

      this.logger.info({ instanceId, result }, 'Current running step retrieved successfully');
      return result;
    } catch (error) {
      this.logger.error({ instanceId, err: error }, 'getCurrentStep failed');
      throw error;
    }
  }



  async workflowPause(payload: { meta?: any } & WorkflowPause) {
    const { meta, ...dto } = payload;

    try {
      const instance = await this.repo.findActiveById<any>(
        'workflowInstance',
        dto.id
      );

      if (!instance) {
        return ResponseFactory.notFound('Workflow instance not found');
      }


      const currentStatus = instance?.workflowStatus
      if (currentStatus !== 'running') {
        return ResponseFactory.badRequest(
          `Workflow cannot be paused in '${currentStatus}' state`,
        );
      }

      const currentStepInstance = await this.repo.findFirst<any>(
        'workflowStepInstance',
        {
          workflowInstanceId: dto.id,
          stepStatus: 'running',
          isDeleted: false,
        },
        {
          stepStatus: true,
          inputData: true,
          retryCount: true,
          step: {
            select: {
              stepCode: true,
              stepName: true,
              stepOrder: true,
              config: true,
            },
          },
        },
      );
      await this.repo.update(
        'workflowInstance',
        { id: dto.id },
        {
          workflowStatus: "paused",
          updatedBy:meta?.createdBy
        },
      );

      await this.auditHelper.log({
        entityId: dto.id,
        actionDesc: 'PAUSE',
        sourceService: 'orchestration-service',
        severity: 'INFO',
        metadata: {
          previousStatus: currentStatus,
          newStatus: 'PAUSED',
        },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });
      return {
        workflowInstanceId: dto.id,
        workflowStatus: "paused",
        currentStepCode: currentStepInstance?.step?.stepCode ?? null,
        currentStepName: currentStepInstance?.step?.stepName ?? null,
        currentStepOrder: currentStepInstance?.step?.stepOrder ?? null,
        currentStepStatus: currentStepInstance?.status?.keyName ?? null,
      };

    } catch (error) {
      this.logger.error(
        { error: error.message, stack: error.stack },
        'Workflow pause failed',
      );

      throw error;

    }
  }

  async workflowResume(payload: { meta?: any } & WorkflowResume) {
    const { meta, ...dto } = payload;

    try {
      const instance = await this.repo.findActiveById<any>(
        'workflowInstance',
        dto.id,
      );

      if (!instance) {
        return ResponseFactory.notFound('Workflow instance not found');
      }

      if (instance.workflowStatus === 'paused') {
        return ResponseFactory.badRequest(
          `Workflow cannot be resumed from '${instance.workflowStatus}' state`,
        );
      }

      const currentStepInstance = await this.repo.findFirst<any>(
        'workflowStepInstance',
        {
          workflowInstanceId: dto.id,
          stepStatus: 'running',
          isDeleted: false,
        },
        {
          id: true,
          stepStatus: true,
          step: {
            select: {
              stepCode: true,
              stepName: true,
              stepOrder: true,
            },
          },
        },
      );

      if (!currentStepInstance) {
        return ResponseFactory.badRequest(
          'No running step found to resume',
        );
      }

      await this.repo.update(
        'workflowInstance',
        { id: dto.id },
        { workflowStatus: 'running',updatedBy:meta?.createdBy
 },
      );

      await this.auditHelper.log({
        entityId: dto.id,
        actionDesc: 'RESUME',
        sourceService: 'orchestration-service',
        severity: 'INFO',
        metadata: {
          previousStatus: 'paused',
          newStatus: 'running',
          resumedBy: dto.resumedBy ?? null,
          resumeReason: dto.resumeReason ?? null,
        },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });

      return {
        workflowInstanceId: dto.id,
        workflowStatus: 'running',
        currentStepCode: currentStepInstance.step.stepCode,
        currentStepName: currentStepInstance.step.stepName,
        currentStepOrder: currentStepInstance.step.stepOrder,
        currentStepStatus: 'running',
      };
    } catch (error) {
      this.logger.error(
        { error: error.message, stack: error.stack },
        'Workflow resume failed',
      );
      throw error;
    }
  }



  async workflowCancel(payload: { meta?: any } & WorkflowCancel) {
    const { meta, ...dto } = payload;
    try {
      const instance = await this.repo.findActiveById<any>(
        'workflowInstance',
        dto.id
      );

      if (!instance) {
        return ResponseFactory.notFound('Workflow instance not found');
      }

      const statusKv = instance?.workflowStatus

      if (!statusKv) {
        return ResponseFactory.badRequest('Workflow status not found');
      }

      const currentStatus = statusKv;
      if (['completed', 'cancelled'].includes(currentStatus)) {
        ResponseFactory.badRequest(
          `Workflow already ${currentStatus}`,
        );
      }


      // Get current step
      const currentStepInstance = await this.repo.findFirst<any>(
        'workflowStepInstance',
        { workflowInstanceId: dto.id, isDeleted: false },

        {
          step: {
            select: {
              stepCode: true,
              stepName: true,
              stepOrder: true,
            },
          },
        },
      );

      // Update workflow to CANCELLED
      await this.repo.update(
        'workflowInstance',
        { id: dto.id },
        {
          workflowStatus: "cancelled",
         updatedBy:meta?.createdBy

        },
      );


      // Audit log
      await this.auditHelper.log({
        entityId: dto.id,
        actionDesc: 'CANCEL',
        sourceService: 'orchestration-service',
        severity: 'INFO',
        metadata: {
          previousStatus: currentStatus,
          newStatus: 'CANCELLED',
          cancelledBy: dto.cancelledBy,
          cancelReason: dto.cancelReason ?? null,
        },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });

      let result = {
        workflowInstanceId: dto.id,
        workflowStatus: 'cancelled',
        currentStepCode: currentStepInstance?.step?.stepCode ?? null,
      };
      return result
    } catch (error) {
      this.logger.error(
        { error: error.message, stack: error.stack },
        'Workflow cancel failed',
      );

      throw error
    }
  }

 async workflowComplete(payload: { meta?: any } & WorkflowComplete) {
  const { meta, ...dto } = payload;
  try {
    const instance = await this.repo.findFirst<any>(
      'workflowInstance',
      { id: dto.id, isDeleted: false },
    );

    if (!instance) {
      return ResponseFactory.notFound('Workflow instance not found');
    }

    const allowedWorkflowStatuses = ['running', 'paused', 'pending'];
    if (!allowedWorkflowStatuses.includes(instance.workflowStatus)) {
      return ResponseFactory.badRequest(
        `Workflow cannot proceed in ${instance.workflowStatus} state`
      );
    }

    const stepInstance = await this.repo.findFirst<any>(
      'workflowStepInstance',
      {
        workflowInstanceId: dto.id,
        stepStatus: { in: ['pending', 'running'] },
        isActive: true,
        isDeleted: false,
      },
      {
        id: true,
        stepStatus: true,
        step: {
          select: {
            stepCode: true,
            stepName: true,
            stepOrder: true,
          },
        },
      },
    );

    if (!stepInstance) {
      return ResponseFactory.notFound('Workflow step instance not found');
    }
// if (stepInstance.step.stepType.keyName !== 'user-task') { 
//  return ResponseFactory.badRequest( 'Only USER-TASK steps can be manually completed', ); }
    await this.repo.update(
      'workflowStepInstance',
      { id: stepInstance.id },
      {
        outputData: dto.workflowInput,
        stepStatus: 'completed',
        updatedBy:meta?.createdBy

      },
    );

    const incompleteSteps = await this.repo.findFirst<any>(
      'workflowStepInstance',
      {
        workflowInstanceId: dto.id,
        stepStatus: { in: ['pending', 'running'] },
        isDeleted: false,
      }
    );

    let newWorkflowStatus = instance.workflowStatus;
    if (!incompleteSteps) {
      await this.repo.update(
        'workflowInstance',
        { id: dto.id },
        { workflowStatus: 'completed' }
      );
      newWorkflowStatus = 'completed';
    }

    await this.auditHelper.log({
      entityId: stepInstance.id,
      actionDesc: 'STEP_COMPLETE',
      sourceService: 'orchestration-service',
      severity: 'INFO',
      metadata: {
        workflowInstanceId: dto.id,
        stepCode: stepInstance.step.stepCode,
      },
      requestId: meta?.requestId,
      correlationId: meta?.correlationId,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return {
      workflowInstanceId: dto.id,
      workflowStatus: newWorkflowStatus,
      currentStepCode: stepInstance.step.stepCode,
      currentStepName: stepInstance.step.stepName,
      currentStepOrder: stepInstance.step.stepOrder,
      currentStepStatus: 'completed',
    };

  } catch (error) {
    this.logger.error(
      { error: error.message, stack: error.stack },
      'Workflow complete failed',
    );
    throw error;
  }
}



}



