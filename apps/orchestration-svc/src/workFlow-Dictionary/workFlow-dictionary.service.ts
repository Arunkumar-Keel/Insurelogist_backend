import { Injectable } from '@nestjs/common';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { PrismaService } from '../prisma/prisma.service';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { ResponseFactory } from '@app/shared';
import { WorkflowDictionary } from './interface/workflow-dicitionary.interface';
import { DynamicGrpcValidationService } from '@app/shared/grpc/dynamic-grpc-validation.service';

@Injectable()
export class WorkflowDictionaryService {
  private readonly repo: RepositoryService;

  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async createWorkflowDictionary(data: any) {

    await this.grpcValidator.verify(
      'masters',
      'GetGeneralKeyValueStore',
      { id: data.gProductId },
      'general product',
      { returnData: true }
    );
    await this.grpcValidator.verify(
      'api_engine',
      'GetInsurerRegistry',
      { id: data.iRegistryId },
      'iRegister',
      { returnData: true }
    );
    const workflow = await this.repo.create('workflowDictionary', {
      code: data.code,
      name: data.name,
      gProductId: data.gProductId,
      iRegistryId: data.iRegistryId,
      workflowCategoryId: data.workflowCategoryId,
      description: data.description,
      version: data.version,
      effectiveFrom: data.effectiveFrom ? new Date(data.effectiveFrom) : null,
      effectiveTo: data.effectiveTo ? new Date(data.effectiveTo) : null,
      isActive: data.is_active ?? true,
      createdBy: data.created_by,
    });

    return workflow;
  }

  async getWorkflowDictionary(id: string) {
    const workflow = await this.repo.findFirst('workflowDictionary', {
      id,
      isDeleted: false,
    });

    if (!workflow) {
      throw new Error('Workflow dictionary not found');
    }

    return workflow;
  }

  async updateWorkflowDictionary(id: string, dto: any) {
    const workflow = await this.repo.findFirst('workflowDictionary', {
      id,
      isDeleted: false,
    });

    if (!workflow) {
      throw new Error('Workflow dictionary not found');
    }

    const updateData: any = {};
    if (dto.code !== undefined) updateData.code = dto.code;
    if (dto.name !== undefined) updateData.name = dto.name;
    if (dto.gProductId !== undefined) updateData.gProductId = dto.gProductId;
    if (dto.iRegistryId !== undefined) updateData.iRegistryId = dto.iRegistryId;
    if (dto.workflowCategoryId !== undefined) updateData.workflowCategoryId = dto.workflowCategoryId;
    if (dto.description !== undefined) updateData.description = dto.description;
    if (dto.version !== undefined) updateData.version = dto.version;
    if (dto.effective_from !== undefined) updateData.effectiveFrom = new Date(dto.effective_from);
    if (dto.effective_to !== undefined) updateData.effectiveTo = new Date(dto.effective_to);
    if (dto.is_active !== undefined) updateData.isActive = dto.is_active;
    if (dto.updated_by !== undefined) updateData.updatedBy = dto.updated_by;

    const updated = await this.repo.update('workflowDictionary', { id }, updateData);
    return updated;
  }

  async listWorkflowDictionaries(payload: any) {
    console.log(payload,"hbjbhbh")
    const {
      page = 1,
      limit = 10,
      filters = {},
      sortBy = 'createdAt',
      sortOrder = 'desc',
      searchTerm,
      dropdown = false,
    } = payload;

    const filterMapping: any = { isDeleted: false };
    if (filters.code) filterMapping.code = filters.code;
    if (filters.gProductId) filterMapping.gProductId = filters.gProductId;
    if (filters.iRegistryId) filterMapping.iRegistryId = filters.iRegistryId;
    if (filters.workflowCategoryId) filterMapping.workflowCategoryId = filters.workflowCategoryId;
    if (filters.version) filterMapping.version = filters.version;
    if (filters.isActive !== undefined) filterMapping.isActive = filters.isActive === 'true';

    const { where, orderBy, take, skip } = buildQueryOptions({
      entityName: 'workflowDictionary',
      filters: filterMapping,
      searchTerm,
      sortBy,
      sortOrder,
      page,
      limit,
      dropdown,
      deletedField: 'isDeleted',
    });

    const query: any = {
      where, orderBy,
      include: {
        workflowCategory: true,
      }
    };
    if (!dropdown) {
      if (take) query.take = take;
      if (skip) query.skip = skip;
    }

    const [workflows, total] = await Promise.all([
      this.repo.findAll('workflowDictionary', query),
      this.repo.count('workflowDictionary', where),
    ]);



    // Check if workflows is valid before mapping
    if (!workflows || !Array.isArray(workflows)) {
      return {
        items: [],
        total: 0,
        page,
        totalPages: 0,
      };
    }

    const itemsWithProductNames = await Promise.all(
      workflows.map(async (workflow: any) => {
        let gProductName = null;

        if (workflow.gProductId) {
          try {
            const productData = await this.grpcValidator.verify(
              'masters',
              'GetGeneralKeyValueStore',
              { id: workflow.gProductId },
              'general product',
              { returnData: true }
            );

            gProductName = productData?.keyName || null;
          } catch (error) {
            console.error(`Failed to fetch product name for gProductId ${workflow.gProductId}:`, error);
          }
        }
console.log(workflow,"jnnjnjnjnn")
        return workflow;
      })
    );

    return {
      items: itemsWithProductNames,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async deleteWorkflowDictionaries(ids: string[] | string) {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : ids.split(',').map(id => id.trim()).filter(Boolean);

      if (idArray.length === 0) {
        return ResponseFactory.validationError([
          { code: 'INVALID_ARGUMENT', message: 'No valid IDs provided for deletion' },
        ]);
      }

      const existing = await this.repo.findAll<WorkflowDictionary>('workflowDictionary', {
        where: { id: { in: idArray }, isDeleted: false },
      });

      const foundIds = existing.map(w => w.id);
      const notFoundIds = idArray.filter(id => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        return ResponseFactory.notFound(
          `Workflow dictionaries with IDs ${notFoundIds.join(', ')} not found or already deleted`
        );
      }

      await this.repo.updateMany(
        'workflowDictionary',
        { id: { in: foundIds } },
        {
          isDeleted: true,
          deletedAt: new Date(),
        }
      );

      return ResponseFactory.success({
        deleted_count: foundIds.length,
        deleted_ids: foundIds,
      });

    } catch (error) {
      throw error;
    }
  }

  async getWorkFlowDefinition(data : any){

const workflowDefinition = await this.repo.findFirst('workflowDictionary',{
  where: {
    insurerRegistry: {
      gInsurerId: data.insurerId  
    },
    gProductId: data.productType, 
    code: data.workFlowCode,
    isActive: true,
    isDeleted: false
  },
  include: {
    steps: {
      orderBy: { stepOrder: 'asc' },
      include: {
        stepType: true
      }
    }
  }
});
return workflowDefinition
  }

  private toResponse(workflow: any, gProductName?: string | null) {
    return {
      id: workflow.id,
      code: workflow.code,
      name: workflow.name,
      gProductId: workflow.gProductId,
      gProductName: gProductName || null,
      iRegistryId: workflow.iRegistryId,
      workflowCategoryId: workflow.workflowCategoryId,
      description: workflow.description,
      version: workflow.version,
      effective_from: workflow.effectiveFrom?.toISOString(),
      effective_to: workflow.effectiveTo?.toISOString(),
      is_active: workflow.isActive,
      created_at: workflow.createdAt.toISOString(),
      updated_at: workflow.updatedAt.toISOString(),
    };
  }

  private transformToProtoFormat(workflow: any): any {
  return {
    id: workflow.id,
    code: workflow.code,
    name: workflow.name,
    g_product_id: workflow.gProductId,
    i_registry_id: workflow.iRegistryId,
    workflow_category_id: workflow.workflowCategoryId || '',
    description: workflow.description || '',
    version: workflow.version,
    effective_from: workflow.effectiveFrom?.toISOString() || '',
    effective_to: workflow.effectiveTo?.toISOString() || '',
    is_active: workflow.isActive,
    is_deleted: workflow.isDeleted,
    created_by: workflow.createdBy || '',
    updated_by: workflow.updatedBy || '',
    deleted_by: workflow.deletedBy || '',
    created_at: workflow.createdAt?.toISOString() || '',
    updated_at: workflow.updatedAt?.toISOString() || '',
    deleted_at: workflow.deletedAt?.toISOString() || '',
    steps: workflow.steps?.map((step: any) => this.transformStepToProtoFormat(step)) || []
  };
}

/**
 * Transform workflow step to Proto format
 */
private transformStepToProtoFormat(step: any): any {
  return {
    id: step.id,
    workflow_dictionary_id: step.workflowDictionaryId,
    step_code: step.stepCode,
    step_name: step.stepName,
    step_type_id: step.stepTypeId,
    step_order: step.stepOrder,
    is_parallel: step.isParallel || false,
    is_optional: step.isOptional || false,
    config: step.config ? JSON.stringify(step.config) : '',
    schema_id: step.schemaId || '',
    is_active: step.isActive,
    is_deleted: step.isDeleted,
    created_by: step.createdBy || '',
    updated_by: step.updatedBy || '',
    deleted_by: step.deletedBy || '',
    created_at: step.createdAt?.toISOString() || '',
    updated_at: step.updatedAt?.toISOString() || '',
    deleted_at: step.deletedAt?.toISOString() || '',
    step_type: step.stepType ? {
      id: step.stepType.id,
      category_id: step.stepType.categoryId,
      key_name: step.stepType.keyName,
      parent_key_id: step.stepType.parentKeyId || '',
      metadata: step.stepType.metadata ? JSON.stringify(step.stepType.metadata) : '',
      is_active: step.stepType.isActive,
      is_deleted: step.stepType.isDeleted,
      created_at: step.stepType.createdAt?.toISOString() || '',
      updated_at: step.stepType.updatedAt?.toISOString() || ''
    } : null
  };
}
}