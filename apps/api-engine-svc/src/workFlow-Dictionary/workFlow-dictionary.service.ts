import { Injectable } from '@nestjs/common';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { PrismaService } from '../prisma-service/prisma.service';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { DynamicGrpcValidationService } from '../../../../libs/grpc/dynamic-grpc-validation.service';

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
    console.log('dataaaaaa', data);
    
    await this.grpcValidator.verify(
      'masters',
      'GetGeneralKeyValueStore',
      { id: data.gProductId },
      'general product',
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

    return this.toResponse(workflow);
  }

  async getWorkflowDictionary(id: string) {
    const workflow = await this.repo.findFirst('workflowDictionary', {
      id,
      isDeleted: false,
    });
console.log('workflowworkflow in m svc',
  workflow
);

    if (!workflow) {
      throw new Error('Workflow dictionary not found');
    }

    return this.toResponse(workflow);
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
    return this.toResponse(updated);
  }

  async listWorkflowDictionaries(payload: any) {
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

    const query: any = { where, orderBy,
       include: {
        insurerRegistry: true, 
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

    console.log('workflowsworkflows', workflows);
    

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
      workflows.map(async (workflow : any) => {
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
        
        return this.toResponse(workflow, gProductName);
      })
    );
     
    return {
      items: itemsWithProductNames,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async deleteWorkflowDictionaries(ids: string[], deletedBy?: string) {
    const existing = await this.repo.findAll('workflowDictionary', {
      where: { id: { in: ids }, isDeleted: false },
    });

    const foundIds = existing.map((w: any) => w.id);
    const notFoundIds = ids.filter(id => !foundIds.includes(id));

    await Promise.all(
      foundIds.map((id: string) =>
        this.repo.update('workflowDictionary', { id }, {
          isDeleted: true,
          deletedBy,
          deletedAt: new Date(),
        }),
      ),
    );

    return {
      success: notFoundIds.length === 0,
      deleted_count: foundIds.length,
      failed_ids: notFoundIds,
    };
  }

  private toResponse(workflow: any, gProductName?: string | null) {
    console.log(workflow, gProductName );
    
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
}