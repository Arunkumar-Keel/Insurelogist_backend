import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Injectable, Inject } from '@nestjs/common';
import type { Logger } from 'pino';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import { ResponseFactory } from '@app/shared';

@Injectable()
export class WorkflowJourneyService {
  constructor(
    private readonly repo: RepositoryService,
    private readonly auditHelper: AuditPublisher,
    @Inject('LOGGER') private readonly logger: Logger,
  ) {}

  /**
   * Resolves the next workflow code in the journey for a product/insurer
   */
  async getNextWorkflow(params: {
    gProductId: string;
    currentWorkflowCode: string;
    gInsurerId?: string;
    gSubProductId?: string;
  }) {
    const { gProductId, currentWorkflowCode, gInsurerId, gSubProductId } = params;

    // 1. Try exact match with sub-product override first
    if (gInsurerId && gSubProductId) {
      const exactMatch = await this.repo.findFirst<any>('workflowJourney', {
        gProductId,
        gInsurerId,
        gSubProductId,
        currentWorkflowCode,
        isActive: true,
        isDeleted: false,
      });
      if (exactMatch) {
        return exactMatch;
      }
    }

    // 2. Try insurer-level journey override (without sub-product restriction)
    if (gInsurerId) {
      const insurerMatch = await this.repo.findFirst<any>('workflowJourney', {
        gProductId,
        gInsurerId,
        currentWorkflowCode,
        isActive: true,
        isDeleted: false,
      });
      if (insurerMatch) {
        return insurerMatch;
      }
    }

    // 3. Fallback to generic product default journey (gInsurerId: null)
    const defaultMatch = await this.repo.findFirst<any>('workflowJourney', {
      gProductId,
      gInsurerId: null,
      currentWorkflowCode,
      isActive: true,
      isDeleted: false,
    });

    if (defaultMatch) {
      return defaultMatch;
    }

    // 4. Fallback search by currentWorkflowCode only across any product
    const codeMatch = await this.repo.findFirst<any>('workflowJourney', {
      currentWorkflowCode,
      isActive: true,
      isDeleted: false,
    });

    return codeMatch || null;
  }

  async listJourneys(params: {
    page?: number;
    limit?: number;
    gProductId?: string;
    gInsurerId?: string;
    gSubProductId?: string;
    currentWorkflowCode?: string;
  }) {
    const page = params.page && params.page > 0 ? Number(params.page) : 1;
    const limit = params.limit && params.limit > 0 ? Number(params.limit) : 100;
    const skip = (page - 1) * limit;

    const where: any = {
      isDeleted: false,
      ...(params.gProductId ? { gProductId: params.gProductId } : {}),
      ...(params.gInsurerId ? { gInsurerId: params.gInsurerId } : {}),
      ...(params.gSubProductId ? { gSubProductId: params.gSubProductId } : {}),
      ...(params.currentWorkflowCode
        ? { currentWorkflowCode: params.currentWorkflowCode }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.repo.findAll<any>('workflowJourney', {
        where,
        orderBy: { stageSequence: 'asc' },
        skip,
        take: limit,
      }),
      this.repo.count('workflowJourney', { where }),
    ]);

    return {
      items,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async createJourney(
    data: {
      gProductId: string;
      gSubProductId?: string;
      gInsurerId?: string;
      currentWorkflowCode: string;
      nextWorkflowCode: string;
      stageSequence: number;
      transitionConditionJson?: string;
      description?: string;
    },
    meta?: any,
  ) {
    const transitionCondition = data.transitionConditionJson
      ? JSON.parse(data.transitionConditionJson)
      : null;

    const newJourney = await this.repo.create<any, any>('workflowJourney', {
      gProductId: data.gProductId,
      gSubProductId: data.gSubProductId || null,
      gInsurerId: data.gInsurerId || null,
      currentWorkflowCode: data.currentWorkflowCode,
      nextWorkflowCode: data.nextWorkflowCode,
      stageSequence: data.stageSequence || 1,
      transitionCondition,
      description: data.description || null,
    });

    if (meta?.authorization) {
      await this.auditHelper
        .log({
          entityTypeId: 'workflowJourney',
          entityId: newJourney.id,
          actionDesc: 'CREATE',
          sourceService: 'orchestration-svc',
          severity: 'INFO',
          deltaData: newJourney,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) =>
          this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }),
        );
    }

    return newJourney;
  }

  async updateJourney(
    id: string,
    data: {
      gProductId?: string;
      gSubProductId?: string;
      gInsurerId?: string;
      currentWorkflowCode?: string;
      nextWorkflowCode?: string;
      stageSequence?: number;
      transitionConditionJson?: string;
      description?: string;
      isActive?: boolean;
    },
    meta?: any,
  ) {
    const existing = await this.repo.findFirst<any>('workflowJourney', {
      id,
      isDeleted: false,
    });
    if (!existing) {
      throw ResponseFactory.notFound(`WorkflowJourney entry not found for ID: ${id}`);
    }

    const transitionCondition =
      data.transitionConditionJson !== undefined
        ? data.transitionConditionJson
          ? JSON.parse(data.transitionConditionJson)
          : null
        : existing.transitionCondition;

    const updated = await this.repo.update<any, any>(
      'workflowJourney',
      { id },
      {
        ...(data.gProductId ? { gProductId: data.gProductId } : {}),
        ...(data.gSubProductId !== undefined
          ? { gSubProductId: data.gSubProductId }
          : {}),
        ...(data.gInsurerId !== undefined ? { gInsurerId: data.gInsurerId } : {}),
        ...(data.currentWorkflowCode
          ? { currentWorkflowCode: data.currentWorkflowCode }
          : {}),
        ...(data.nextWorkflowCode
          ? { nextWorkflowCode: data.nextWorkflowCode }
          : {}),
        ...(data.stageSequence !== undefined
          ? { stageSequence: data.stageSequence }
          : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
        transitionCondition,
      },
    );

    if (meta?.authorization) {
      await this.auditHelper
        .log({
          entityTypeId: 'workflowJourney',
          entityId: id,
          actionDesc: 'UPDATE',
          sourceService: 'orchestration-svc',
          severity: 'INFO',
          fullAfterData: updated,
          fullBeforeData: existing,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) =>
          this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }),
        );
    }

    return updated;
  }

  async deleteJourney(id: string, meta?: any) {
    const existing = await this.repo.findFirst<any>('workflowJourney', {
      id,
      isDeleted: false,
    });
    if (!existing) {
      throw ResponseFactory.notFound(`WorkflowJourney entry not found for ID: ${id}`);
    }

    await this.repo.update(
      'workflowJourney',
      { id },
      { isDeleted: true, deletedAt: new Date() },
    );

    if (meta?.authorization) {
      await this.auditHelper
        .log({
          entityTypeId: 'workflowJourney',
          entityId: id,
          actionDesc: 'DELETE',
          sourceService: 'orchestration-svc',
          severity: 'INFO',
          deltaData: { deletedId: id, isDeleted: true },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) =>
          this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }),
        );
    }

    return { success: true, message: 'WorkflowJourney deleted successfully' };
  }
}
