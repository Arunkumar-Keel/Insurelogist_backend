import { Injectable } from '@nestjs/common';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { PrismaService } from '../prisma/prisma.service';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { ResponseFactory } from '@app/shared';
import { WorkflowStepDependency, WorkflowStepDependencyWithRelations } from './interface/workFlow-stepDependency.interface'
import { WorkflowStep } from '../workflow-binding/interface/workflow-binding.interface';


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
      await this.repo.findFirst<WorkflowStepDependencyWithRelations>(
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

    if (
      workflowStepDependency.step?.isDeleted ||
      workflowStepDependency.dependsOnStep?.isDeleted ||
      workflowStepDependency.dependencyType?.isDeleted
    ) {
      return ResponseFactory.notFound('Workflow step dependency not found');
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

    const filterMapping: any = { isDeleted: false };

    if (filters.stepId) filterMapping.stepId = filters.stepId;
    if (filters.dependsOnStepId) filterMapping.dependsOnStepId = filters.dependsOnStepId;
    if (filters.dependencyTypeId) filterMapping.dependencyTypeId = filters.dependencyTypeId;
    if (filters.isActive !== undefined) {
      filterMapping.isActive = filters.isActive === true || filters.isActive === 'true';
    }

    const { where, orderBy, take, skip, select } = buildQueryOptions({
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

   const finalWhere = {
  ...where,
  step: { isDeleted: false },
  dependsOnStep: { isDeleted: false },
  dependencyType: { isDeleted: false },
};

const query: any = {
  where: finalWhere,
  orderBy,
  ...(take !== undefined && { take }),
  ...(skip !== undefined && { skip }),
};


    if (dropdown) {
      query.select = select;
    } else {
      query.include = {
        step: true,
        dependsOnStep: true,
        dependencyType: true,
      };
    }

   const [deps, total] = await this.repo.runInTransaction(async () => [
  await this.repo.findAll('workflowStepDependency', query),
  await this.repo.count('workflowStepDependency', finalWhere),
]);
return {
  items:deps,
  total,
  page,
  limit,
  totalPages: limit && limit > 0 ? Math.ceil(total / limit) : 1,
};
  }




  async deleteWorkflowStepDependencies(ids: string[], deletedBy?: string) {
    if (!ids?.length) {
      throw ResponseFactory.badRequest('At least one ID is required for deletion');
    }

    const existing: any = await this.repo.findAll('workflowStepDependency', {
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






  
}
