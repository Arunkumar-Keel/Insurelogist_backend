import { Injectable } from "@nestjs/common";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { PrismaService } from "../prisma/prisma.service";
import { buildQueryOptions } from "@app/shared/utils/query-utils";
import { ResponseFactory } from "@app/shared";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { safe } from "@app/shared/utils/safe-execute";

@Injectable()
export class WorkflowStepService {
  private readonly repo: RepositoryService;

  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async createWorkflowStep(data: any) {
    try {
      const workflowDictionary = await this.repo.findFirst(
        "workflowDictionary",
        {
          id: data.workflowDictionaryId,
          isDeleted: false,
        }
      );

      if (!workflowDictionary) {
        return ResponseFactory.notFound(
          `Workflow dictionary with id ${data.workflowDictionaryId} not found`
        );
      }
      const Step = await this.repo.findFirst("orchestKeyValueStore", {
        id: data.stepTypeId,
        isDeleted: false,
      });

      if (!Step) {
        return ResponseFactory.notFound(
          `Workflow Step with id ${data.stepTypeId} not found`
        );
      }
      if (data.schemaId) {
        let schemaExists = await this.grpcValidator.verify(
          "api_engine",
          "GetSchema",
          { id: data.schemaId },
          "schema",
          { returnData: true }
        );

        if (!schemaExists) {
          return ResponseFactory.notFound("schema not found");
        }
      }
      // Check for duplicate step code
      const existingStep = await this.repo.findFirst("workflowStep", {
        workflowDictionaryId: data.workflowDictionaryId,
        stepCode: data.stepCode,
        isDeleted: false,
      });

      if (existingStep) {
        throw ResponseFactory.conflict(
          `Step with code '${data.stepCode}' already exists in this workflow`
        );
      }

      const workflowStep = await this.repo.create("workflowStep", {
        workflowDictionaryId: data.workflowDictionaryId,
        stepCode: data.stepCode,
        stepName: data.stepName,
        stepTypeId: data.stepTypeId,
        stepOrder: data.stepOrder,
        isParallel: data.isParallel ?? false,
        isOptional: data.isOptional ?? false,
        config: data.config,
        schemaId: data.schemaId || null,
        isActive: data.isActive ?? true,
        createdBy: data.created_by || null,
      });
      const protoMessage = this.toProtoMessage(workflowStep);
      return protoMessage;
    } catch (error) {
      console.error("Error in createWorkflowStep:", error);
      throw error;
    }
  }

 async getWorkflowStep(id: string) {
  const workflowStep = await this.repo.findFirst<any>(
    'workflowStep',
    {
      id,
      isDeleted: false,
    },
    undefined,
    {
      workflowDefinition: true,
      dependencies: true,
      dependents: true,
      bindings: true,
      fieldMappings: true,
      stepInstances: true,
      stepType: true,
      insurerWorkflowConfigs: true,
    }
  );

  if (!workflowStep) {
    throw ResponseFactory.notFound('Workflow step not found');
  }

  if (workflowStep.workflowDefinition?.isDeleted) {
    throw ResponseFactory.notFound('Workflow step not found');
  }

  if (workflowStep.stepType?.isDeleted) {
    throw ResponseFactory.notFound('Workflow step not found');
  }

  const hasDeletedDependency =
    workflowStep.dependencies?.some(d => d.isDeleted) ||
    workflowStep.dependents?.some(d => d.isDeleted) ||
    workflowStep.bindings?.some(b => b.isDeleted) ||
    workflowStep.fieldMappings?.some(fm => fm.isDeleted) ||
    workflowStep.stepInstances?.some(si => si.isDeleted) ||
    workflowStep.insurerWorkflowConfigs?.some(c => c.isDeleted);

  if (hasDeletedDependency) {
    throw ResponseFactory.notFound('Workflow step not found');
  }
  let schema: any = null;
  if (workflowStep.schemaId) {
    const schemaResult = await safe(
      this.grpcValidator.verify(
        'api_engine',
        'GetSchema',
        { id: workflowStep.schemaId },
        'schema',
        { returnData: true }
      )
    );

  schema = schemaResult;

    if (!schema) {
      throw ResponseFactory.notFound('Workflow step not found');
    }
  }
let result={
  ...workflowStep,
  schema
}
  return result;
}



  async updateWorkflowStep(id: string, dto: any) {
    const workflowStep = await this.repo.findFirst("workflowStep", {
      id,
      isDeleted: false,
    });

    if (!workflowStep) {
      throw ResponseFactory.notFound("Workflow step not found");
    }

    // Validate workflow dictionary if being updated
    if (dto.workflowDictionaryId !== undefined) {
      const workflowDictionary = await this.repo.findFirst(
        "workflowDictionary",
        {
          id: dto.workflowDictionaryId,
          isDeleted: false,
        }
      );

      if (!workflowDictionary) {
        throw ResponseFactory.notFound(
          `Workflow dictionary with id ${dto.workflowDictionaryId} not found`
        );
      }
    }
    if (dto.stepTypeId) {
      const Step = await this.repo.findFirst("orchestKeyValueStore", {
        id: dto.stepTypeId,
        isDeleted: false,
      });

      if (!Step) {
        return ResponseFactory.notFound(
          `Workflow Step with id ${dto.stepTypeId} not found`
        );
      }
    }
    if (dto.schemaId) {
      let schemaExists = await this.grpcValidator.verify(
        "api_engine",
        "GetSchema",
        { id: dto.schemaId },
        "schema",
        { returnData: true }
      );

      if (!schemaExists) {
        return ResponseFactory.notFound("schema not found");
      }
    }
    if (dto.stepCode !== undefined || dto.workflowDictionaryId !== undefined) {
      const targetWorkflowId =
        dto.workflowDictionaryId || (workflowStep as any).workflowDictionaryId;
      const targetStepCode = dto.stepCode || (workflowStep as any).stepCode;

      const existingStep = await this.repo.findFirst("workflowStep", {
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

    // Build update data (map camelCase proto to Prisma snake_case)
    const updateData: any = {};
    if (dto.workflowDictionaryId !== undefined)
      updateData.workflowDictionaryId = dto.workflowDictionaryId;
    if (dto.stepCode !== undefined) updateData.stepCode = dto.stepCode;
    if (dto.stepName !== undefined) updateData.stepName = dto.stepName;
    if (dto.stepTypeId !== undefined) updateData.stepTypeId = dto.stepTypeId;
    if (dto.stepOrder !== undefined) updateData.stepOrder = dto.stepOrder;
    if (dto.isParallel !== undefined) updateData.isParallel = dto.isParallel;
    if (dto.isOptional !== undefined) updateData.isOptional = dto.isOptional;
    if (dto.config !== undefined) updateData.config = dto.config;
    if (dto.schemaId !== undefined) updateData.schemaId = dto.schemaId;
    if (dto.isActive !== undefined) updateData.isActive = dto.isActive;
    if (dto.updated_by !== undefined) updateData.updatedBy = dto.updated_by;

    const updated = await this.repo.update("workflowStep", { id }, updateData);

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

    const filterMapping: any = { isDeleted: false };

    if (filters.workflowDictionaryId)
      filterMapping.workflowDictionaryId = filters.workflowDictionaryId;

    if (filters.stepTypeId) filterMapping.stepTypeId = filters.stepTypeId;

    if (filters.stepCode) filterMapping.stepCode = filters.stepCode;

    if (filters.stepOrder !== undefined)
      filterMapping.stepOrder = filters.stepOrder;

    if (filters.isParallel !== undefined)
      filterMapping.isParallel =
        filters.isParallel === true || filters.isParallel === "true";

    if (filters.isOptional !== undefined)
      filterMapping.isOptional =
        filters.isOptional === true || filters.isOptional === "true";

    if (filters.schemaId) filterMapping.schemaId = filters.schemaId;

    if (filters.isActive !== undefined)
      filterMapping.isActive =
        filters.isActive === true || filters.isActive === "true";

  const { where, orderBy, take, skip, select } = buildQueryOptions({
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

  if (dropdown) {
     query.select = {
    ...select,
    schemaId: true,
     }
  } else {
    query.include = {
      workflowDefinition: true,
      stepType: true,
      dependencies: true,
      dependents: true,
      bindings: true,
      fieldMappings: true,
      stepInstances: true,
      insurerWorkflowConfigs: true,
    };
    query.take = take;
    query.skip = skip;
  }

  const steps = await this.repo.findAll<any>('workflowStep', query);

  const validSteps = (
    await Promise.all(
      steps.map(async (step: any) => {
        if (step.workflowDefinition?.isDeleted) return null;
        if (step.stepType?.isDeleted) return null;

        const hasDeletedChild =
          step.dependencies?.some(d => d.isDeleted) ||
          step.dependents?.some(d => d.isDeleted) ||
          step.bindings?.some(b => b.isDeleted) ||
          step.fieldMappings?.some(fm => fm.isDeleted) ||
          step.stepInstances?.some(si => si.isDeleted) ||
          step.insurerWorkflowConfigs?.some(c => c.isDeleted);

        if (hasDeletedChild) return null;

        let schema:any = null;
        if (step.schemaId) {
          schema = await safe(
            this.grpcValidator.verify(
              'api_engine',
              'GetSchema',
              { id: step.schemaId },
              'schema',
              { returnData: true }
            )
          );

          if (!schema) return null;
        }

        return {
          ...step,
          schema,
        };
      })
    )
  ).filter(Boolean);

  const total = validSteps.length;

  return {
    items: validSteps,
    total,
    page,
    limit,
    totalPages: limit && limit > 0 ? Math.ceil(total / limit) : 1,
  };
}

    



  async deleteWorkflowSteps(ids: string[], deletedBy?: string) {
    if (!ids || ids.length === 0) {
      throw ResponseFactory.badRequest(
        "At least one ID is required for deletion"
      );
    }

    const existing = await this.repo.findAll("workflowStep", {
      where: { id: { in: ids }, isDeleted: false },
    });

    const foundIds = existing.map((step: any) => step.id);
    const notFoundIds = ids.filter((id) => !foundIds.includes(id));

    await Promise.all(
      foundIds.map((id: string) =>
        this.repo.update(
          "workflowStep",
          { id },
          {
            isDeleted: true,
            deletedBy,
            deletedAt: new Date(),
          }
        )
      )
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
    const missingFields = requiredFields.filter((field) => !data[field]);
    if (missingFields.length > 0) {
      throw ResponseFactory.badRequest(
        `Missing required fields: ${missingFields.join(", ")}`
      );
    }
  }

  private validateConfig(config: any) {
    // Proto expects config as string (JSON string)
    // Handle empty string or null
    if (!config || config === "") {
      return null;
    }

    if (config === "[object Object]") {
      throw ResponseFactory.badRequest(
        "Config was not properly serialized. Please ensure config is sent as a valid JSON string."
      );
    }

    // If it's a string, validate it's valid JSON
    if (typeof config === "string") {
      try {
        const parsed = JSON.parse(config);
        if (
          typeof parsed !== "object" ||
          Array.isArray(parsed) ||
          parsed === null
        ) {
          throw new Error("Config must be an object");
        }
        // Return the parsed object for Prisma (Prisma stores Json type)
        return parsed;
      } catch (error) {
        throw ResponseFactory.badRequest(
          `Invalid JSON format for config field: ${error.message}`
        );
      }
    }

    // If it's already an object (shouldn't happen from proto), validate and return
    if (
      typeof config === "object" &&
      !Array.isArray(config) &&
      config !== null
    ) {
      return config;
    }

    throw ResponseFactory.badRequest("Config must be a valid JSON string");
  }
private async getSchema(schemaId?: string) {
  if (!schemaId) return null;

  return safe(
    this.grpcValidator.verify(
      'api_engine',
      'GetSchema',
      { id: schemaId },
      'schema',
      { returnData: true }
    )
  );
}

  // Convert Prisma model to proto WorkflowStep message (camelCase)
  private toProtoMessage(step: any) {
    return {
      id: step.id,
      workflowDictionaryId: step.workflowDictionaryId,
      stepTypeId: step.stepTypeId,
      stepCode: step.stepCode,
      stepName: step.stepName,
      workflowDictionary: step.workflowDefinition,
      stepType: step.stepType,
      stepOrder: step.stepOrder,
      isParallel: step.isParallel,
      isOptional: step.isOptional,
      config: step.config ? JSON.stringify(step.config) : null, // Proto expects string
      schemaId: step.schemaId || undefined,
      isActive: step.isActive,
      isDeleted: step.isDeleted,
      createdBy: step.createdBy || undefined,
      updatedBy: step.updatedBy || undefined,
      deletedBy: step.deletedBy || undefined,
      createdAt: step.createdAt?.toISOString() || '',
      updatedAt: step.updatedAt?.toISOString() || '',
      deletedAt: step.deletedAt?.toISOString() || undefined,
    };
  }
}
