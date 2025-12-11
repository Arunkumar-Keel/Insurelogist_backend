import { Injectable } from '@nestjs/common';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { PrismaService } from '../prisma/prisma.service';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { ResponseFactory } from '@app/shared';
import {WorkflowStepDependency} from './interface/workFlow-stepDependency.interface'
import { WorkflowStep } from '../workflow-binding/interface/workflow-binding.interface';
enum WorkflowDependencyType {
  prerequisite = 'prerequisite',
  conditional = 'conditional',
  parallel_join_all = 'parallel_join_all',
  parallel_join_any = 'parallel_join_any',
  event_wait = 'event_wait',
  webhook_callback = 'webhook_callback',
  approval_gate = 'approval_gate',
  data_ready = 'data_ready',
  sla_timeout = 'sla_timeout',
  error_gate = 'error_gate',
  manual_trigger = 'manual_trigger',
}

@Injectable()
export class WorkflowStepDependencyService {
  private readonly repo: RepositoryService;

  constructor(private readonly prisma: PrismaService) {
    this.repo = new RepositoryService(prisma);
  }


  async createWorkflowStepDependency(data: any) {

    try {
      const workflowstepExists = await this.repo.findFirst<WorkflowStep>(
             'workflowStep',
             { id: data.stepId, isDeleted: false }
           );
           if (!workflowstepExists) {
     
             return ResponseFactory.notFound('workflow step not found');
           }
              const workflowdependsstepExists = await this.repo.findFirst<WorkflowStep>(
             'workflowStep',
             { id: data.dependsOnStepId, isDeleted: false }
           );
           if (!workflowdependsstepExists) {
     
             return ResponseFactory.notFound('workflow dependsonstep not found');
           }
             const dependencyType = await this.repo.findFirst<WorkflowStep>(
             'orchestKeyValueStore',
             { id: data.dependencyTypeId, isDeleted: false }
           );
           if (!dependencyType) {
     
             return ResponseFactory.notFound('workflow dependencyType not found');
           }
      const existingDependency = await this.repo.findFirst('workflowStepDependency', {
        stepId: data.stepId,
        dependsOnStepId: data.dependsOnStepId,
        dependencyTypeId: data.dependencyTypeId,
        isDeleted: false,
      });

      if (existingDependency) {
        throw ResponseFactory.conflict('This dependency relationship already exists');
      }

    
      const workflowStepDependency = await this.repo.create('workflowStepDependency', {
        stepId: data.stepId,
        dependsOnStepId: data.dependsOnStepId,
        dependencyTypeId: data.dependencyTypeId,
        conditionExpression: data.conditionExpression || null,
        description: data.description || null,
        isActive: data.isActive ?? true,
        createdBy: data.createdBy || null,
      });

      return workflowStepDependency;
    } catch (error) {
      console.error('Error in createWorkflowStepDependency:', error);
      throw error;
    }
  }


  async getWorkflowStepDependency(id: string) {

 const workflowStepDependency =
    await this.repo.findFirst(
      'workflowStepDependency',
      { id, isDeleted: false },
      undefined, 
      {
        step: true,
        dependsOnStep: true,
        dependencyType: true,
      }
    );
    if (!workflowStepDependency) {
      throw ResponseFactory.notFound('Workflow step dependency not found');
    }
    return workflowStepDependency;
  }

  async updateWorkflowStepDependency(id: string, dto: any) {
    const existing = await this.repo.findFirst<WorkflowStepDependency>(
      'workflowStepDependency',
      { id, isDeleted: false }
    );
    if (!existing) {
      return ResponseFactory.notFound('Workflow step dependency not found');
    }
    if (dto.stepId) {
      const stepExists = await this.repo.findFirst('workflowStep', {
        id: dto.stepId,
        isDeleted: false,
      });
      if (!stepExists) {
        return ResponseFactory.notFound('Workflow step not found');
      }
    }

    if (dto.dependsOnStepId) {
      const dependsOnExists = await this.repo.findFirst('workflowStep', {
        id: dto.dependsOnStepId,
        isDeleted: false,
      });
      if (!dependsOnExists) {
        return ResponseFactory.notFound('DependsOn step not found');
      }
    }

    if (dto.dependencyTypeId) {
      const dependencyTypeExists = await this.repo.findFirst('orchestKeyValueStore', {
        id: dto.dependencyTypeId,
        isDeleted: false,
      });
      if (!dependencyTypeExists) {
        return ResponseFactory.notFound('Dependency type not found');
      }
    }
    if (dto.stepId || dto.dependsOnStepId || dto.dependencyTypeId) {
      const duplicate = await this.repo.findFirst('workflowStepDependency', {
        stepId: dto.stepId ?? existing.stepId,
        dependsOnStepId: dto.dependsOnStepId ?? existing.dependsOnStepId,
        dependencyTypeId: dto.dependencyTypeId ?? existing.dependencyTypeId,
        isDeleted: false,
        NOT: { id },
      });
     if (duplicate) {
        return ResponseFactory.conflict('This dependency relationship already exists');
      }
    }
    const updateData: any = {
      ...(dto.stepId !== undefined && { stepId: dto.stepId }),
      ...(dto.dependsOnStepId !== undefined && { dependsOnStepId: dto.dependsOnStepId }),
      ...(dto.dependencyTypeId !== undefined && { dependencyTypeId: dto.dependencyTypeId }),
      ...(dto.conditionExpression !== undefined && { conditionExpression: dto.conditionExpression }),
      ...(dto.description !== undefined && { description: dto.description }),
      ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      ...(dto.updated_by !== undefined && { updatedBy: dto.updated_by }),
    };

    const updated = await this.repo.update('workflowStepDependency', { id }, updateData);
    return updated;
  }

  async listWorkflowStepDependencies(payload: any) {
    const {
      page = 1,
      limit = 10,
      filters = {},
      sortBy = 'createdAt',
      sortOrder = 'asc',
      searchTerm,
      dropdown = false,
    } = payload;

    if (page < 1) throw ResponseFactory.badRequest('Page must be greater than 0');
    if (limit < 1 || limit > 100) {
      throw ResponseFactory.badRequest('Limit must be between 1 and 100');
    }

    const filterMapping: any = { isDeleted: false };

    if (filters.stepId) filterMapping.stepId = filters.stepId;
    if (filters.dependsOnStepId) filterMapping.dependsOnStepId = filters.dependsOnStepId;

    if (filters.dependencyType) {
      this.validateDependencyType(filters.dependencyType);
      filterMapping.dependencyType = filters.dependencyType;
    }

    if (filters.isActive !== undefined) {
      filterMapping.isActive = filters.isActive === 'true' || filters.isActive === true;
    }

    const { where, orderBy, take, skip } = buildQueryOptions({
      entityName: 'workflowStepDependency',
      filters: filterMapping,
      searchTerm,
      sortBy,
      sortOrder,
      page,
      limit,
      dropdown,
      deletedField: 'isDeleted',
    });

    const query: any = { where, orderBy};
    console.log('queryquery', query);
    
    if (!dropdown) {
      if (take) query.take = take;
      if (skip) query.skip = skip;
    }

    const [deps, total] = await Promise.all([
      this.repo.findAll('workflowStepDependency', query),
      this.repo.count('workflowStepDependency', where),
    ]);

    return {
      workflow_step_dependencies: deps.map(dep => this.toProtoMessage(dep)),
      total_count: total,
      page,
      page_size: Math.ceil(total / limit),
    };
  }


  async deleteWorkflowStepDependencies(ids: string[], deletedBy?: string) {
    if (!ids?.length) {
      throw ResponseFactory.badRequest('At least one ID is required for deletion');
    }

    const existing : any = await this.repo.findAll('workflowStepDependency', {
      where: { id: { in: ids }, isDeleted: false },
    });

    const foundIds = existing.map(dep => dep.id);
    const notFoundIds = ids.filter(id => !foundIds.includes(id));

    await Promise.all(
      foundIds.map(id =>
        this.repo.update('workflowStepDependency', { id }, {
          isDeleted: true,
          deletedBy,
          deletedAt: new Date(),
        })
      )
    );

    return {
      success: notFoundIds.length === 0,
      deleted_count: foundIds.length,
      failed_ids: notFoundIds,
    };
  }

  private validateRequiredFields(data: any, required: string[]) {
    const missing = required.filter(field => !data[field]);
    if (missing.length) {
      throw ResponseFactory.badRequest(`Missing required fields: ${missing.join(', ')}`);
    }
  }

  private validateDependencyType(dependencyType: string) {
    const allowed = Object.values(WorkflowDependencyType);
    if (!allowed.includes(dependencyType as WorkflowDependencyType)) {
      throw ResponseFactory.badRequest(
        `Invalid dependency type '${dependencyType}'. Must be one of: ${allowed.join(', ')}`
      );
    }
  }

  private async validateStepsExist(stepId: string, dependsOnStepId: string) {
    const [step, dependsOn] = await Promise.all([
      this.repo.findFirst('workflowStep', { id: stepId, isDeleted: false }),
      this.repo.findFirst('workflowStep', { id: dependsOnStepId, isDeleted: false }),
    ]);

    if (!step) throw ResponseFactory.notFound(`Workflow step with id ${stepId} not found`);
    if (!dependsOn)
      throw ResponseFactory.notFound(`Workflow step with id ${dependsOnStepId} not found`);
  }

  private async checkCircularDependency(stepId: string, dependsOn: string, excludeId?: string) {
    const existingPath = await this.findDependencyPath(dependsOn, stepId, excludeId);
    if (existingPath) {
      throw ResponseFactory.badRequest('This dependency would create a circular dependency chain');
    }
  }

  private async findDependencyPath(from: string, to: string, excludeId?: string): Promise<boolean> {
    const visited = new Set<string>();
    const queue = [from];

    while (queue.length) {
      const current = queue.shift()!;
      if (current === to) return true;

      if (visited.has(current)) continue;
      visited.add(current);

      const where: any = { stepId: current, isDeleted: false };
      if (excludeId) where.id = { not: excludeId };

      const dependencies : any = await this.repo.findAll('workflowStepDependency', { where });
      dependencies.forEach(dep => queue.push(dep.dependsOnStepId));
    }

    return false;
  }

  private toProtoMessage(dep: any) {
    return {
      id: dep.id,
      stepId: dep.stepId,
      dependsOnStepId: dep.dependsOnStepId,
      dependencyType: dep.dependencyType,
      conditionExpression: dep.conditionExpression ?? undefined,
      description: dep.description ?? undefined,
      isActive: dep.isActive,
      isDeleted: dep.isDeleted,
      created_by: dep.createdBy ?? undefined,
      updated_by: dep.updatedBy ?? undefined,
      deleted_by: dep.deletedBy ?? undefined,
      created_at: dep.createdAt?.toISOString() ?? '',
      updated_at: dep.updatedAt?.toISOString() ?? '',
      deleted_at: dep.deletedAt?.toISOString() ?? undefined,
    };
  }
}
