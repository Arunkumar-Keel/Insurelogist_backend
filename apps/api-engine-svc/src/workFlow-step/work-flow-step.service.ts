import { Injectable, BadRequestException } from '@nestjs/common';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { PrismaService } from '../prisma-service/prisma.service';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { DynamicGrpcValidationService } from '../../../../libs/grpc/dynamic-grpc-validation.service';
import { ResponseFactory } from '@app/shared';

enum StepType {
  FORM = 'form',
  API_CALL = 'api_call',
  DECISION = 'decision',
  APPROVAL = 'approval',
  WEBHOOK = 'webhook',
}

@Injectable()
export class WorkflowStepService {
  private readonly repo: RepositoryService;

  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async createWorkflowStep(data: any) {
    console.log('Creating workflow step:', data);

    // Validate required fields
    this.validateRequiredFields(data, [
      'workflow_dictionary_id',
      'step_code',
      'step_name',
      'step_type',
      'step_order',
    ]);

    // Validate stepType enum
    this.validateStepType(data.step_type);

    // Validate stepOrder is a positive integer
    if (typeof data.step_order !== 'number' || data.step_order < 0) {
      throw new BadRequestException('stepOrder must be a non-negative integer');
    }

    // Validate workflow dictionary exists
    const workflowDictionary = await this.repo.findFirst('workflowDictionary', {
      id: data.workflow_dictionary_id,
      isDeleted: false,
    });

    if (!workflowDictionary) {
      throw ResponseFactory.notFound(
        `Workflow dictionary with id ${data.workflow_dictionary_id} not found`
      );
    }

    // Check for duplicate stepCode within the same workflow
    const existingStep = await this.repo.findFirst('workflowStep', {
      workflowDictionaryId: data.workflow_dictionary_id,
      stepCode: data.step_code,
      isDeleted: false,
    });

    if (existingStep) {
      throw new BadRequestException(
        `Step with code '${data.step_code}' already exists in this workflow`
      );
    }

    // Validate schema if provided
    if (data.schema_id) {
      await this.grpcValidator.verify(
        'masters',
        'GetSchema',
        { id: data.schema_id },
        'schema',
        { returnData: true }
      );
    }

    // Validate config is valid JSON if provided
    if (data.config) {
      this.validateConfig(data.config);
    }

    const workflowStep = await this.repo.create('workflowStep', {
      workflowDictionaryId: data.workflow_dictionary_id,
      stepCode: data.step_code,
      stepName: data.step_name,
      stepType: data.step_type,
      stepOrder: data.step_order,
      isParallel: data.is_parallel ?? false,
      isOptional: data.is_optional ?? false,
      config: data.config || null,
      schemaId: data.schema_id || null,
      isActive: data.is_active ?? true,
      createdBy: data.created_by,
    });

    return this.toResponse(workflowStep);
  }

  async getWorkflowStep(id: string) {
    if (!id) {
      throw new BadRequestException('Workflow step ID is required');
    }

    const workflowStep = await this.repo.findFirst('workflowStep', {
      id,
      isDeleted: false,
    });

    if (!workflowStep) {
      throw ResponseFactory.notFound('Workflow step not found');
    }

    return this.toResponse(workflowStep);
  }

  async updateWorkflowStep(id: string, dto: any) {
    if (!id) {
      throw new BadRequestException('Workflow step ID is required');
    }

    const workflowStep = await this.repo.findFirst('workflowStep', {
      id,
      isDeleted: false,
    });

    if (!workflowStep) {
      throw ResponseFactory.notFound('Workflow step not found');
    }

    // Validate stepType if being updated
    if (dto.step_type !== undefined) {
      this.validateStepType(dto.step_type);
    }

    // Validate stepOrder if being updated
    if (dto.step_order !== undefined) {
      if (typeof dto.step_order !== 'number' || dto.step_order < 0) {
        throw new BadRequestException('stepOrder must be a non-negative integer');
      }
    }

    // Validate workflow dictionary if being updated
    if (dto.workflow_dictionary_id !== undefined) {
      const workflowDictionary = await this.repo.findFirst('workflowDictionary', {
        id: dto.workflow_dictionary_id,
        isDeleted: false,
      });

      if (!workflowDictionary) {
        throw ResponseFactory.notFound(
          `Workflow dictionary with id ${dto.workflow_dictionary_id} not found`
        );
      }
    }

    // Check for duplicate stepCode if either stepCode or workflowDictionaryId is being updated
    if (dto.step_code !== undefined || dto.workflow_dictionary_id !== undefined) {
      const targetWorkflowId = dto.workflow_dictionary_id || (workflowStep as any).workflowDictionaryId;
      const targetStepCode = dto.step_code ||  (workflowStep as any).stepCode;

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

    // Validate schema if being updated
    if (dto.schema_id !== undefined && dto.schema_id !== null) {
      await this.grpcValidator.verify(
        'masters',
        'GetSchema',
        { id: dto.schema_id },
        'schema',
        { returnData: true }
      );
    }

    // Validate config if being updated
    if (dto.config !== undefined && dto.config !== null) {
      this.validateConfig(dto.config);
    }

    const updateData: any = {};
    if (dto.workflow_dictionary_id !== undefined) {
      updateData.workflowDictionaryId = dto.workflow_dictionary_id;
    }
    if (dto.step_code !== undefined) updateData.stepCode = dto.step_code;
    if (dto.step_name !== undefined) updateData.stepName = dto.step_name;
    if (dto.step_type !== undefined) updateData.stepType = dto.step_type;
    if (dto.step_order !== undefined) updateData.stepOrder = dto.step_order;
    if (dto.is_parallel !== undefined) updateData.isParallel = dto.is_parallel;
    if (dto.is_optional !== undefined) updateData.isOptional = dto.is_optional;
    if (dto.config !== undefined) updateData.config = dto.config;
    if (dto.schema_id !== undefined) updateData.schemaId = dto.schema_id;
    if (dto.is_active !== undefined) updateData.isActive = dto.is_active;
    if (dto.updated_by !== undefined) updateData.updatedBy = dto.updated_by;

    const updated = await this.repo.update('workflowStep', { id }, updateData);
    return this.toResponse(updated);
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

    // Validate pagination
    if (page < 1) {
      throw new BadRequestException('Page must be greater than 0');
    }
    if (limit < 1 || limit > 100) {
      throw new BadRequestException('Limit must be between 1 and 100');
    }

    const filterMapping: any = { isDeleted: false };
    if (filters.workflowDictionaryId) {
      filterMapping.workflowDictionaryId = filters.workflowDictionaryId;
    }
    if (filters.stepCode) filterMapping.stepCode = filters.stepCode;
    if (filters.stepType) {
      // Validate stepType if provided in filter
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

    const [workflowSteps, total] = await Promise.all([
      this.repo.findAll('workflowStep', query),
      this.repo.count('workflowStep', where),
    ]);

    return {
      workflow_steps: workflowSteps.map(step => this.toResponse(step)),
      total_count: total,
      page,
      page_size: Math.ceil(total / limit),
    };
  }

  async deleteWorkflowSteps(ids: string[], deletedBy?: string) {
    if (!ids || ids.length === 0) {
      throw new BadRequestException('At least one ID is required for deletion');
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

    return {
      success: notFoundIds.length === 0,
      deleted_count: foundIds.length,
      failed_ids: notFoundIds,
    };
  }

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
      throw ResponseFactory.forbidden(
        `Invalid step type '${stepType}'. Must be one of: ${validStepTypes.join(', ')}`
      );
    }
  }

  private validateConfig(config: any) {
    if (typeof config === 'string') {
      try {
        JSON.parse(config);
      } catch (error) {
        throw ResponseFactory.badRequest('Invalid JSON format for config field');
      }
    } else if (typeof config !== 'object' || config === null) {
      throw ResponseFactory.badRequest('Config must be a valid JSON object or string');
    }
  }

  private toResponse(step: any) {
    return {
      id: step.id,
      workflow_dictionary_id: step.workflowDictionaryId,
      step_code: step.stepCode,
      step_name: step.stepName,
      step_type: step.stepType,
      step_order: step.stepOrder,
      is_parallel: step.isParallel,
      is_optional: step.isOptional,
      config: step.config,
      schema_id: step.schemaId,
      is_active: step.isActive,
      is_deleted: step.isDeleted,
      created_by: step.createdBy,
      updated_by: step.updatedBy,
      deleted_by: step.deletedBy,
      created_at: step.createdAt?.toISOString(),
      updated_at: step.updatedAt?.toISOString(),
      deleted_at: step.deletedAt?.toISOString(),
    };
  }
}