import { Injectable } from '@nestjs/common';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { PrismaService } from '../prisma-service/prisma.service';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { ResponseFactory } from '@app/shared';

enum StepType {
  form = 'form',
  api_call = 'api_call',
  decision = 'decision',
  approval = 'approval',
  webhook = 'webhook',
}

@Injectable()
export class WorkflowStepService {
  private readonly repo: RepositoryService;

  constructor(private readonly prisma: PrismaService) {
    this.repo = new RepositoryService(prisma);
  }

  async createWorkflowStep(data: any) {
    console.log('Microservice createWorkflowStep received:', data);

    try {
      // Validate required fields from proto CreateWorkflowStepRequest
      this.validateRequiredFields(data, [
        'workflowDictionaryId',
        'stepCode',
        'stepName',
        'stepType',
        'stepOrder',
      ]);

      // Validate step type
      this.validateStepType(data.stepType);

      // Validate step order
      if (typeof data.stepOrder !== 'number' || data.stepOrder < 0) {
        throw ResponseFactory.badRequest('stepOrder must be a non-negative integer');
      }

      // Validate workflow dictionary exists
      const workflowDictionary = await this.repo.findFirst('workflowDictionary', {
        id: data.workflowDictionaryId,
        isDeleted: false,
      });

      if (!workflowDictionary) {
        throw ResponseFactory.notFound(
          `Workflow dictionary with id ${data.workflowDictionaryId} not found`
        );
      }

      // Check for duplicate step code
      const existingStep = await this.repo.findFirst('workflowStep', {
        workflowDictionaryId: data.workflowDictionaryId,
        stepCode: data.stepCode,
        isDeleted: false,
      });

      if (existingStep) {
        throw ResponseFactory.conflict(
          `Step with code '${data.stepCode}' already exists in this workflow`
        );
      }

      let configToStore = null;
      if (data.config) {
        configToStore = this.validateConfig(data.config);
      }

      console.log('Creating workflow step in DB with:', {
        workflowDictionaryId: data.workflowDictionaryId,
        stepCode: data.stepCode,
        stepName: data.stepName,
        stepType: data.stepType,
        stepOrder: data.stepOrder,
        config: configToStore,
      });

      const workflowStep = await this.repo.create('workflowStep', {
        workflowDictionaryId: data.workflowDictionaryId,
        stepCode: data.stepCode,
        stepName: data.stepName,
        stepType: data.stepType,
        stepOrder: data.stepOrder,
        isParallel: data.isParallel ?? false,
        isOptional: data.isOptional ?? false,
        config: configToStore,
        schemaId: data.schemaId || null,
        isActive: data.isActive ?? true,
        createdBy: data.created_by || null,
      });

      console.log('Created workflow step:', workflowStep);

      // Return proto WorkflowStep message (camelCase)
      const protoMessage = this.toProtoMessage(workflowStep);
      console.log('Returning proto message:', protoMessage);
      
      return protoMessage;
    } catch (error) {
      console.error('Error in createWorkflowStep:', error);
      throw error;
    }
  }

  async getWorkflowStep(id: string) {
    if (!id) {
      throw ResponseFactory.badRequest('Workflow step ID is required');
    }

    const workflowStep = await this.repo.findFirst('workflowStep', {
      id,
      isDeleted: false,
    });

    if (!workflowStep) {
      throw ResponseFactory.notFound('Workflow step not found');
    }

    return this.toProtoMessage(workflowStep);
  }

  async updateWorkflowStep(id: string, dto: any) {
    if (!id) {
      throw ResponseFactory.badRequest('Workflow step ID is required');
    }

    const workflowStep = await this.repo.findFirst('workflowStep', {
      id,
      isDeleted: false,
    });

    if (!workflowStep) {
      throw ResponseFactory.notFound('Workflow step not found');
    }

    if (dto.stepType !== undefined) {
      this.validateStepType(dto.stepType);
    }

    if (dto.stepOrder !== undefined) {
      if (typeof dto.stepOrder !== 'number' || dto.stepOrder < 0) {
        throw ResponseFactory.badRequest('stepOrder must be a non-negative integer');
      }
    }

    // Validate workflow dictionary if being updated
    if (dto.workflowDictionaryId !== undefined) {
      const workflowDictionary = await this.repo.findFirst('workflowDictionary', {
        id: dto.workflowDictionaryId,
        isDeleted: false,
      });

      if (!workflowDictionary) {
        throw ResponseFactory.notFound(
          `Workflow dictionary with id ${dto.workflowDictionaryId} not found`
        );
      }
    }

    if (dto.stepCode !== undefined || dto.workflowDictionaryId !== undefined) {
      const targetWorkflowId = dto.workflowDictionaryId || (workflowStep as any).workflowDictionaryId;
      const targetStepCode = dto.stepCode || (workflowStep as any).stepCode;

      const existingStep = await this.repo.findFirst('workflowStep', {
        workflowDictionaryId: targetWorkflowId,
        stepCode: targetStepCode,
        isDeleted: false,
      });

      if (existingStep && (existingStep as any).id !== id) {
        throw ResponseFactory.conflict(
          `Step with code '${targetStepCode}' already exists in this workflow`
        );
      }
    }

    // Validate config if being updated
    if (dto.config !== undefined && dto.config !== null) {
      dto.config = this.validateConfig(dto.config);
    }

    // Build update data (map camelCase proto to Prisma snake_case)
    const updateData: any = {};
    if (dto.workflowDictionaryId !== undefined) updateData.workflowDictionaryId = dto.workflowDictionaryId;
    if (dto.stepCode !== undefined) updateData.stepCode = dto.stepCode;
    if (dto.stepName !== undefined) updateData.stepName = dto.stepName;
    if (dto.stepType !== undefined) updateData.stepType = dto.stepType;
    if (dto.stepOrder !== undefined) updateData.stepOrder = dto.stepOrder;
    if (dto.isParallel !== undefined) updateData.isParallel = dto.isParallel;
    if (dto.isOptional !== undefined) updateData.isOptional = dto.isOptional;
    if (dto.config !== undefined) updateData.config = dto.config;
    if (dto.schemaId !== undefined) updateData.schemaId = dto.schemaId;
    if (dto.isActive !== undefined) updateData.isActive = dto.isActive;
    if (dto.updated_by !== undefined) updateData.updatedBy = dto.updated_by;

    const updated = await this.repo.update('workflowStep', { id }, updateData);
    
    return this.toProtoMessage(updated);
  }

async listWorkflowSteps(payload: any) {
  const {
    page = 1,
    limit = 10,
    filters = {}, 
    sortBy = 'stepOrder',
    sortOrder = 'asc',
    searchTerm,
    dropdown = false,
  } = payload;

  console.log('Microservice listWorkflowSteps received:', JSON.stringify(payload, null, 2));

  if (page < 1) {
    throw ResponseFactory.badRequest('Page must be greater than 0');
  }
  if (limit < 1 || limit > 100) {
    throw ResponseFactory.badRequest('Limit must be between 1 and 100');
  }

  const filterMapping: any = { isDeleted: false };
  
  // Access filters from the nested filters object
  if (filters.workflowDictionaryId) filterMapping.workflowDictionaryId = filters.workflowDictionaryId;
  if (filters.stepCode) filterMapping.stepCode = filters.stepCode;
  if (filters.stepType) {
    this.validateStepType(filters.stepType);
    filterMapping.stepType = filters.stepType;
  }
  if (filters.stepOrder !== undefined) filterMapping.stepOrder = filters.stepOrder;
  if (filters.isParallel !== undefined) {
    filterMapping.isParallel = filters.isParallel === 'true' || filters.isParallel === true;
  }
  if (filters.isOptional !== undefined) {
    filterMapping.isOptional = filters.isOptional === 'true' || filters.isOptional === true;
  }
  if (filters.schemaId) filterMapping.schemaId = filters.schemaId;
  if (filters.isActive !== undefined) {
    filterMapping.isActive = filters.isActive === 'true' || filters.isActive === true;
  }

  const { where, orderBy, take, skip } = buildQueryOptions({
    entityName: 'workflowStep',
    filters: filterMapping,
    searchTerm,
    sortBy,
    sortOrder,
    page,
    limit,
    dropdown,
    deletedField: 'isDeleted',
  });

  const query: any = { where, orderBy };
  if (!dropdown) {
    if (take) query.take = take;
    if (skip) query.skip = skip;
  }

  console.log('Executing query:', JSON.stringify(query, null, 2));

  const [workflowSteps, total] = await Promise.all([
    this.repo.findAll('workflowStep', query),
    this.repo.count('workflowStep', where),
  ]);

  console.log('Query results - steps:', workflowSteps.length, 'total:', total);

  const response = {
    workflow_steps: workflowSteps.map(step => this.toProtoMessage(step)),
    total_count: total,
    page: page,
    page_size: Math.ceil(total / limit),
  };

  console.log('Returning response:', JSON.stringify(response, null, 2));

  return response;
}

  async deleteWorkflowSteps(ids: string[], deletedBy?: string) {
    if (!ids || ids.length === 0) {
      throw ResponseFactory.badRequest('At least one ID is required for deletion');
    }

    const existing = await this.repo.findAll('workflowStep', {
      where: { id: { in: ids }, isDeleted: false },
    });

    const foundIds = existing.map((step: any) => step.id);
    const notFoundIds = ids.filter(id => !foundIds.includes(id));

    await Promise.all(
      foundIds.map((id: string) =>
        this.repo.update('workflowStep', { id }, {
          isDeleted: true,
          deletedBy,
          deletedAt: new Date(),
        }),
      ),
    );

    // Return proto DeleteWorkflowStepsResponse
    return {
      success: notFoundIds.length === 0,
      deleted_count: foundIds.length,
      failed_ids: notFoundIds,
    };
  }

  // Private helper methods
  private validateRequiredFields(data: any, requiredFields: string[]) {
    const missingFields = requiredFields.filter(field => !data[field]);
    if (missingFields.length > 0) {
      throw ResponseFactory.badRequest(
        `Missing required fields: ${missingFields.join(', ')}`
      );
    }
  }

  private validateStepType(stepType: string) {
    const validStepTypes = Object.values(StepType);
    if (!validStepTypes.includes(stepType as StepType)) {
      throw ResponseFactory.badRequest(
        `Invalid step type '${stepType}'. Must be one of: ${validStepTypes.join(', ')}`
      );
    }
  }

  private validateConfig(config: any) {
    // Proto expects config as string (JSON string)
    // Handle empty string or null
    if (!config || config === '') {
      return null;
    }

    if (config === '[object Object]') {
      throw ResponseFactory.badRequest(
        'Config was not properly serialized. Please ensure config is sent as a valid JSON string.'
      );
    }

    // If it's a string, validate it's valid JSON
    if (typeof config === 'string') {
      try {
        const parsed = JSON.parse(config);
        if (typeof parsed !== 'object' || Array.isArray(parsed) || parsed === null) {
          throw new Error('Config must be an object');
        }
        // Return the parsed object for Prisma (Prisma stores Json type)
        return parsed;
      } catch (error) {
        throw ResponseFactory.badRequest(`Invalid JSON format for config field: ${error.message}`);
      }
    }

    // If it's already an object (shouldn't happen from proto), validate and return
    if (typeof config === 'object' && !Array.isArray(config) && config !== null) {
      return config;
    }

    throw ResponseFactory.badRequest(
      'Config must be a valid JSON string'
    );
  }

  // Convert Prisma model to proto WorkflowStep message (camelCase)
  private toProtoMessage(step: any) {
    return {
      id: step.id,
      workflowDictionaryId: step.workflowDictionaryId,
      stepCode: step.stepCode,
      stepName: step.stepName,
      stepType: step.stepType,
      stepOrder: step.stepOrder,
      isParallel: step.isParallel,
      isOptional: step.isOptional,
      config: step.config ? JSON.stringify(step.config) : '', // Proto expects string
      schemaId: step.schemaId || undefined,
      isActive: step.isActive,
      isDeleted: step.isDeleted,
      created_by: step.createdBy || undefined,
      updated_by: step.updatedBy || undefined,
      deleted_by: step.deletedBy || undefined,
      created_at: step.createdAt?.toISOString() || '',
      updated_at: step.updatedAt?.toISOString() || '',
      deleted_at: step.deletedAt?.toISOString() || undefined,
    };
  }
}