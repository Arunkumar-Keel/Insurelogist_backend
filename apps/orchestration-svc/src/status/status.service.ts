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

      const instance = await this.repo.findFirst<any>(
        'workflowInstance',
        { id: instanceId, isDeleted: false },
      );

      if (!instance) {
        this.logger.warn({ instanceId, meta }, 'Workflow instance not found');

        await this.auditHelper
          .log({
            actionDesc: 'VIEW',
            sourceService: 'orchestration-service',
            severity: 'ERROR',
            metadata: { error: 'Workflow instance not found', instanceId },
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
          })
          .catch((err) =>
            this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }),
          );

        return ResponseFactory.notFound('Workflow instance not found');
      }

      const workflowDictionary = await this.repo.findFirst<any>(
        'workflowDictionary',
        { id: instance.workflowDictionaryId, isDeleted: false },
        { code: true },
      );
      const workflowStatus = await this.repo.findFirst<any>(
        'orchestKeyValueStore',
        { id: instance.workflowStatusId, isDeleted: false },
        { keyName: true, code: true },
      );

      const steps = await this.repo.findAll<any>(
        'workflowStep',
        {
          where: { workflowDictionaryId: instance.workflowDictionaryId, isDeleted: false },
          select: { stepCode: true, stepName: true, stepOrder: true },
          orderBy: { stepOrder: 'asc' },
        },
      );

      const currentStepInstance = await this.repo.findFirst<any>(
        'workflowStepInstance',
        { workflowInstanceId: instanceId, isDeleted: false },
        undefined,
        {
          step: { select: { stepCode: true, stepName: true, stepOrder: true } },
          status: { select: { keyName: true, code: true } },
        },
      );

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
      const nextAction = resolveNextAction(
        workflowStatus?.code ?? null,
        currentStep,
        upcomingStep,
      );
      const result = {
        workflowInstanceId: instanceId,
        workflowCode: workflowDictionary?.code ?? null,
        workflowStatus: workflowStatus?.keyName ?? null,
        workflowStatusCode: workflowStatus?.code ?? null,
        currentStepCode: currentStep?.stepCode ?? null,
        currentStepOrder: currentStep?.stepOrder ?? null,
        currentStepStatus: currentStepInstance?.status?.code ?? null,
        completionPercentage,
        elapsedTime: elapsedMs,
        estimatedTime: estimatedRemainingMs,
        currentStep: currentStep
          ? {
            stepCode: currentStep.stepCode,
            stepName: currentStep.stepName,
            stepOrder: currentStep.stepOrder,
            stepStatus: currentStepInstance?.status?.code ?? null,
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

      const instance = await this.repo.findFirst<any>(
        'workflowInstance',
        { id: instanceId, isDeleted: false },
      );

      if (!instance) {
        this.logger.warn({ instanceId, meta }, 'Workflow instance not found');

        await this.auditHelper
          .log({
            actionDesc: 'VIEW',
            sourceService: 'orchestration-service',
            severity: 'ERROR',
            metadata: { error: 'Workflow instance not found', instanceId },
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
          })
          .catch((err) =>
            this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }),
          );

        return ResponseFactory.notFound('Workflow instance not found');
      }



      const steps = await this.repo.findAll<any>(
        'workflowStep',
        {
          where: { workflowDictionaryId: instance.workflowDictionaryId, isDeleted: false },
          select: { stepCode: true, stepName: true, stepOrder: true, config: true },
          orderBy: { stepOrder: 'asc' },
        },
      );

      const currentStepInstance = await this.repo.findFirst<any>(
        'workflowStepInstance',
        { workflowInstanceId: instanceId, isDeleted: false },
        undefined,
        {
          step: { select: { stepCode: true, stepName: true, stepOrder: true, config: true } },
          status: { select: { keyName: true, code: true } },
        },
      );
      const currentStep = currentStepInstance?.step ?? null;
      const completedSteps = currentStep && currentStep.stepOrder > 1
        ? currentStep.stepOrder - 1
        : 0;
      const totalSteps = steps.length;

      const now = new Date();
      const elapsedMs = instance.startedAt
        ? now.getTime() - new Date(instance.startedAt).getTime()
        : 0;
      const avgStepTimeMs = completedSteps > 0 ? elapsedMs / completedSteps : 0;
      const remainingSteps = Math.max(totalSteps - completedSteps, 0);
      const estimatedRemainingMs = completedSteps > 0 ? avgStepTimeMs * remainingSteps : 0;

      const result = {
        workflowInstanceId: instanceId,
        Step: currentStep
          ? {
            stepCode: currentStep.stepCode,
            stepName: currentStep.stepName,
            stepOrder: currentStep.stepOrder,
            config: currentStep.config,
            stepStatus: currentStepInstance?.status?.code ?? null,
            elapsedTime: elapsedMs,
            estimatedDuration: estimatedRemainingMs,
            inputData: currentStepInstance?.inputData,
            retryCount: currentStepInstance?.retryCount
          }
          : null,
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

 async workflowPause(payload: { meta?: any } & WorkflowPause) {
  const { meta, ...dto } = payload;

  try {
    const instance = await this.repo.findFirst<any>(
      'workflowInstance',
      { id: dto.id, isDeleted: false },
    );

    if (!instance) {
      return ResponseFactory.notFound('Workflow instance not found');
    }

    const statusKv = await this.repo.findFirst<any>(
      'orchestKeyValueStore',
      {
        id: instance.workflowStatusId,
        isDeleted: false,
      },
    );

    if (!statusKv) {
      return ResponseFactory.badRequest('Workflow status not found');
    }

    const currentStatus = statusKv.keyName;

    if (currentStatus === 'running') {
      return ResponseFactory.badRequest(
        'Workflow is currently RUNNING and cannot be paused',
      );
    }

    const pausedStatusKv = await this.repo.findFirst<any>(
      'orchestKeyValueStore',
      { keyName: 'paused', isDeleted: false },
    );

    if (!pausedStatusKv) {
      return ResponseFactory.badRequest('PAUSED status not configured');
    }

    const currentStepInstance = await this.repo.findFirst<any>(
      'workflowStepInstance',
      { workflowInstanceId: dto.id, isDeleted: false },
      undefined,
      {
        step: {
          select: {
            stepCode: true,
            stepName: true,
            stepOrder: true,
          },
        },
        status: { select: { keyName: true } },
      },
    );

    await this.repo.update(
      'workflowInstance',
      { id: dto.id },
      {
        workflowStatusId: pausedStatusKv.id,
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
      workflowStatus: 'PAUSED',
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

    return ResponseFactory.createErrorResponse(
      'Unable to pause workflow',
    );
  }
}

 async workflowResume(payload: { meta?: any } & WorkflowResume) {
  const { meta, ...dto } = payload;

  try {
    const instance = await this.repo.findFirst<any>(
      'workflowInstance',
      { id: dto.id, isDeleted: false },
    );
    if (!instance) {
      return ResponseFactory.notFound('Workflow instance not found');
    }

    const statusKv = await this.repo.findFirst<any>(
      'orchestKeyValueStore',
      {
        id: instance.workflowStatusId,
        isDeleted: false,
      },
    );

    if (!statusKv) {
      return ResponseFactory.badRequest('Workflow status not found');
    }
    if (statusKv.code !== 'PAUSED') {
      return ResponseFactory.badRequest(
        `Workflow cannot be resumed from status ${statusKv.code}`,
      );
    }

    const runningStatusKv = await this.repo.findFirst<any>(
      'orchestKeyValueStore',
      { code: 'RUNNING', isDeleted: false },
    );

    if (!runningStatusKv) {
      return ResponseFactory.badRequest('RUNNING status not configured');
    }

    // Get current step
    const currentStepInstance = await this.repo.findFirst<any>(
      'workflowStepInstance',
      { workflowInstanceId: dto.id, isDeleted: false },
      undefined,
      {
        step: {
          select: {
            stepCode: true,
            stepName: true,
            stepOrder: true,
          },
        },
        status: { select: { code: true } },
      },
    );

    // Update workflow status to RUNNING
    await this.repo.update(
      'workflowInstance',
      { id: dto.id },
      {
        workflowStatusId: runningStatusKv.id,
      },
    );

    // Audit log
    await this.auditHelper.log({
      entityId: dto.id,
      actionDesc: 'RESUME',
      sourceService: 'orchestration-service',
      severity: 'INFO',
      metadata: {
        previousStatus: statusKv.keyName,
        newStatus: 'RUNNING',
        resumedBy: dto.resumedBy,
        resumeReason: dto.resumeReason ?? null,
      },
      requestId: meta?.requestId,
      correlationId: meta?.correlationId,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    let result={
      workflowInstanceId: dto.id,
      workflowStatus: 'RUNNING',
      currentStepCode: currentStepInstance?.step?.stepCode ?? null,
    }
    return result;

  } catch (error) {
    this.logger.error(
      { error: error.message, stack: error.stack },
      'Workflow resume failed',
    );

    return ResponseFactory.createErrorResponse(
      'Unable to resume workflow',
    );
  }
}

async workflowCancel(payload: { meta?: any } & WorkflowCancel) {
  const { meta, ...dto } = payload;
  try {
    const instance = await this.repo.findFirst<any>(
      'workflowInstance',
      { id: dto.id, isDeleted: false },
    );

    if (!instance) {
      return ResponseFactory.notFound('Workflow instance not found');
    }

    const statusKv = await this.repo.findFirst<any>(
      'orchestKeyValueStore',
      { id: instance.workflowStatusId, isDeleted: false },
    );

    if (!statusKv) {
      return ResponseFactory.badRequest('Workflow status not found');
    }

    const currentStatus = statusKv.code;
   if (['COMPLETED', 'CANCELLED'].includes(currentStatus)) {
  ResponseFactory.badRequest(
    `Workflow already ${currentStatus}`,
  );
}


    // Get CANCELLED status
    const cancelledStatusKv = await this.repo.findFirst<any>(
      'orchestKeyValueStore',
      { code: 'CANCELLED', isDeleted: false },
    );
    if (!cancelledStatusKv) {
      return ResponseFactory.badRequest('CANCELLED status not configured');
    }

    // Get current step
    const currentStepInstance = await this.repo.findFirst<any>(
      'workflowStepInstance',
      { workflowInstanceId: dto.id, isDeleted: false },
      undefined,
      {
        step: {
          select: {
            stepCode: true,
            stepName: true,
            stepOrder: true,
          },
        },
        status: { select: { code: true } },
      },
    );

    // Update workflow to CANCELLED
    await this.repo.update(
      'workflowInstance',
      { id: dto.id },
      {
        workflowStatusId: cancelledStatusKv.id,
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

let result={
      workflowInstanceId: dto.id,
      workflowStatus: 'CANCELLED',
      currentStepCode: currentStepInstance?.step?.stepCode ?? null,
    };
return result
  } catch (error) {
    this.logger.error(
      { error: error.message, stack: error.stack },
      'Workflow cancel failed',
    );

    return ResponseFactory.createErrorResponse(
      'Unable to cancel workflow',
    );
  }
}

async workflowComplete(payload: { meta?: any } & WorkflowComplete) {
    const { meta, ...dto } = payload;

  try {
    /* ------------------ LOAD WORKFLOW INSTANCE ------------------ */
    const instance = await this.repo.findFirst<any>(
      'workflowInstance',
      { id: dto.id, isDeleted: false },
    );

    if (!instance) {
      ResponseFactory.notFound('Workflow instance not found');
    }

    /* ------------------ VALIDATE WORKFLOW STATE ------------------ */
    const workflowStatus = await this.repo.findFirst<any>(
      'orchestKeyValueStore',
      { id: instance.workflowStatusId, isDeleted: false },
    );

    if (!workflowStatus) {
      ResponseFactory.badRequest('Workflow status not found');
    }

    if (['RUNNING', 'PAUSED'].includes(workflowStatus.code)) {
      ResponseFactory.badRequest(
        `Workflow in ${workflowStatus.code} state cannot be completed`,
      );
    }

    /* ------------------ LOAD CURRENT STEP INSTANCE ------------------ */
    const stepInstance = await this.repo.findFirst<any>(
      'workflowStepInstance',
      { workflowInstanceId: dto.id, isDeleted: false },
      undefined,
      {
        step: {
          select: {
            id: true,
            stepCode: true,
            stepType: true,
          },
        },
        status: { select: { code: true } },
      },
    );

    if (!stepInstance) {
      ResponseFactory.notFound('Workflow step instance not found');
    }

    /* ------------------ VALIDATE STEP TYPE ------------------ */
    if (stepInstance.step.stepType !== 'user-task') {
      ResponseFactory.badRequest(
        'Only USER-TASK steps can be manually completed',
      );
    }

    /* ------------------ VALIDATE STEP STATUS ------------------ */
    const allowedStatuses = [
      'WAITING_FOR_USER',
      'PENDING',
      'RUNNING',
    ];

    if (!allowedStatuses.includes(stepInstance.status.code)) {
      ResponseFactory.badRequest(
        `Step in ${stepInstance.status.code} state cannot be completed`,
      );
    }

    /* ------------------ LOAD COMPLETED STATUS ------------------ */
    const completedStatus = await this.repo.findFirst<any>(
      'orchestKeyValueStore',
      { code: 'COMPLETED', isDeleted: false },
    );

    if (!completedStatus) {
      ResponseFactory.badRequest('COMPLETED status not configured');
    }

    /* ------------------ UPDATE STEP INSTANCE ------------------ */
    await this.repo.update(
      'workflowStepInstance',
      { id: stepInstance.id },
      {
        outputData: dto.workflowInput,
        statusId: completedStatus.id,
        completedAt: new Date(),
      },
    );

    /* ------------------ AUDIT LOG ------------------ */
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

    /* ------------------ SUCCESS RESPONSE ------------------ */
    return {
      workflowInstanceId: dto.id,
      stepCode: stepInstance.step.stepCode,
      stepStatus: 'COMPLETED',
    };

  } catch (error) {
    this.logger.error(
      { error: error.message, stack: error.stack },
      'Workflow complete failed',
    );

    ResponseFactory.internalError('Unable to complete workflow step');
  }

}

}



