import { Inject, Injectable } from "@nestjs/common";
import { buildQueryOptions } from "@app/shared/utils/query-utils";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { ResponseFactory } from "@app/shared";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";
import { PrismaService } from "../prisma-service/prisma.service";
import {
  CreateFormTemplateDto,
  UpdateFormTemplateDto,
} from "../dtos/form-template.dto";
import { FormTemplate } from "../interface/form-template.interface";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";

@Injectable()
export class FormTemplateService {
  private readonly repo: RepositoryService;

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditHelper: AuditPublisher,
    private readonly grpcValidator: DynamicGrpcValidationService,
    @Inject("LOGGER") private readonly logger: Logger
  ) {
    this.repo = new RepositoryService(prisma);
  }
  /**
   * Validates that all section IDs exist in FormSection table
   */
  private async validateSectionIds(
    sectionIds: string[]
  ): Promise<{ valid: boolean; invalidIds: string[] }> {
    if (!sectionIds || sectionIds.length === 0) {
      return { valid: true, invalidIds: [] };
    }

    const existingSections = await this.prisma.formSection.findMany({
      where: {
        id: { in: sectionIds },
        isDeleted: false,
      },
      select: { id: true },
    });

    const existingIds = existingSections.map((section) => section.id);
    const invalidIds = sectionIds.filter((id) => !existingIds.includes(id));

    return {
      valid: invalidIds.length === 0,
      invalidIds,
    };
  }

  async createFormTemplate(payload: { meta?: any } & CreateFormTemplateDto) {
    const { meta, ...dto } = payload;

    try {
      // Validate blueprint exists
      const blueprint = await this.prisma.formBlueprint.findFirst({
        where: { id: dto.blueprintId, isDeleted: false },
      });

      if (!blueprint) {
        this.logger.warn(
          {
            action: "CREATE_FORM_TEMPLATE_BLUEPRINT_NOT_FOUND",
            blueprintId: dto.blueprintId,
          },
          "Form blueprint not found"
        );
        return ResponseFactory.notFound("Form blueprint not found");
      }

      const uiSchema = await this.prisma.formUiSchema.findFirst({
        where: { id: dto.uiSchemaId, isDeleted: false },
      });

      if (!uiSchema) {
        this.logger.warn(
          {
            action: "CREATE_FORM_TEMPLATE_UI_SCHEMA_NOT_FOUND",
            uiSchemaId: dto.uiSchemaId,
          },
          "Form UI schema not found"
        );
        return ResponseFactory.notFound("Form UI schema not found");
      }

      const sectionValidation = await this.validateSectionIds(dto.sectionIds);
      if (!sectionValidation.valid) {
        return ResponseFactory.notFound(
          `Form sections not found for IDs: ${sectionValidation.invalidIds.join(", ")}`
        );
      }

      const existing = await this.prisma.formTemplate.findFirst({
        where: {
          blueprintId: dto.blueprintId,
          name: dto.name,
          version: dto.version,
          isDeleted: false,
        },
      });

      if (existing) {
        this.logger.warn(
          {
            action: "CREATE_FORM_TEMPLATE_DUPLICATE",
            name: dto.name,
            version: dto.version,
          },
          "Form template already exists"
        );
        return ResponseFactory.conflict(
          "Form template with this name and version already exists for this blueprint"
        );
      }

      const newFormTemplate = await this.prisma.formTemplate.create({
        data: {
          blueprintId: dto.blueprintId,
          uiSchemaId: dto.uiSchemaId,
          sectionIds: dto.sectionIds,
          name: dto.name,
          displayLabel: dto.displayLabel,
          validationRules: dto.validationRules || null,
          conditionalLogic: dto.conditionalLogic || null,
          version: dto.version,
          isActive: dto.isActive ?? true,
          createdBy: "user001",
        },
      });

      this.logger.info(
        { action: "CREATE_FORM_TEMPLATE_SUCCESS", id: newFormTemplate.id },
        "Form template created successfully"
      );

      await this.auditHelper
        .log({
          entityId: newFormTemplate.id,
          actionDesc: "CREATE",
          sourceService: "api-engine-service",
          severity: "INFO",
          fullAfterData: newFormTemplate,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );

      return this.enrichWithRelationNames(newFormTemplate);
    } catch (error) {
      this.logger.error(
        {
          action: "CREATE_FORM_TEMPLATE_ERROR",
          name: dto.name,
          error: error.message,
          stack: error.stack,
        },
        "Error creating form template"
      );

      await this.auditHelper
        .log({
          actionDesc: "CREATE",
          sourceService: "api-engine-service",
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );

      throw error;
    }
  }

  async getFormTemplate(id: string, meta?: any) {
    try {
      const formTemplate = await this.repo.findFirst<FormTemplate>(
        "formTemplate",
        { id, isDeleted: false }
      );

      if (!formTemplate) {
        this.logger.warn(
          {
            action: "GET_FORM_TEMPLATE_NOT_FOUND",
            formTemplateId: id,
          },
          "Form template not found"
        );

        return ResponseFactory.notFound("Form template not found");
      }

      this.logger.info(
        {
          action: "GET_FORM_TEMPLATE_SUCCESS",
          formTemplateId: formTemplate.id,
          formTemplateName: formTemplate.name,
        },
        "Fetched form template successfully"
      );

      await this.auditHelper
        .log({
          entityId: formTemplate.id,
          actionDesc: "VIEW",
          sourceService: "api-engine-service",
          severity: "INFO",
          fullAfterData: formTemplate,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );

      return this.enrichWithRelationNames(formTemplate);
    } catch (error) {
      this.logger.error(
        {
          action: "GET_FORM_TEMPLATE_ERROR",
          formTemplateId: id,
          error: error.message,
          stack: error.stack,
        },
        "Error fetching form template"
      );

      await this.auditHelper
        .log({
          actionDesc: "VIEW",
          sourceService: "api-engine-service",
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );

      throw error;
    }
  }

  async listFormTemplate(
    page: number = 1,
    limit: number = 10,
    filters: {
      isActive?: boolean;
      isDeleted?: boolean;
      blueprintId?: string;
      uiSchemaId?: string;
      name?: string;
      createdBy?: string;
      updatedBy?: string;
    } = {},
    sortBy: string = "createdAt",
    sortOrder: "asc" | "desc" = "desc",
    searchTerm?: string,
    dropdown: boolean = false
  ) {
    const enforcedFilters = {
      ...filters,
      isDeleted: false,
    };

    const { where, orderBy, take, skip, select } = buildQueryOptions({
      entityName: "formTemplate",
      filters: enforcedFilters,
      sortBy,
      sortOrder,
      searchTerm,
      page,
      limit,
      dropdown,
      deletedField: "isDeleted",
    });

    let items: FormTemplate[] = [];
    let total = 0;

    if (dropdown && select) {
      items = await this.repo.findAll<FormTemplate>("formTemplate", {
        where,
        select,
        orderBy,
      });
      total = items.length;
    } else {
      items = await this.repo.findAll<FormTemplate>("formTemplate", {
        where,
        orderBy,
        take,
        skip,
      });
      total = await this.repo.count("formTemplate", where);
    }

    const enrichedItems = await Promise.all(
      items.map((item) => this.enrichWithRelationNames(item))
    );

    return {
      items: enrichedItems,
      totalItems: total,
      currentPage: dropdown ? 0 : page,
      totalPages: dropdown ? 0 : Math.ceil(total / limit),
    };
  }

  async updateFormTemplate(id: string, dto: UpdateFormTemplateDto, meta?: any) {
    try {
      const existing = await this.repo.findFirst<FormTemplate>("formTemplate", {
        id,
        isDeleted: false,
      });

      if (!existing) {
        this.logger.warn(
          {
            action: "UPDATE_FORM_TEMPLATE_NOT_FOUND",
            formTemplateId: id,
          },
          "Form template not found for update"
        );

        return ResponseFactory.notFound("Form template not found");
      }

      // Validate blueprint if being updated
      if (dto.blueprintId) {
        const blueprint = await this.prisma.formBlueprint.findFirst({
          where: { id: dto.blueprintId, isDeleted: false },
        });
        if (!blueprint) {
          return ResponseFactory.notFound("Form blueprint not found");
        }
      }

      // Validate UI schema if being updated
      if (dto.uiSchemaId) {
        const uiSchema = await this.prisma.formUiSchema.findFirst({
          where: { id: dto.uiSchemaId, isDeleted: false },
        });
        if (!uiSchema) {
          return ResponseFactory.notFound("Form UI schema not found");
        }
      }

      if (dto.sectionIds) {
        const sectionValidation = await this.validateSectionIds(dto.sectionIds);
        if (!sectionValidation.valid) {
          this.logger.warn(
            {
              action: "UPDATE_FORM_TEMPLATE_INVALID_SECTIONS",
              invalidSectionIds: sectionValidation.invalidIds,
            },
            "Invalid section IDs provided"
          );
          return ResponseFactory.notFound(
            `Form sections not found for IDs: ${sectionValidation.invalidIds.join(", ")}`
          );
        }
      }

      // Check for duplicate
      if (dto.name || dto.version || dto.blueprintId) {
        const nameToCheck = dto.name ?? existing.name;
        const versionToCheck = dto.version ?? existing.version;
        const blueprintIdToCheck = dto.blueprintId ?? existing.blueprintId;

        const duplicate = await this.prisma.formTemplate.findFirst({
          where: {
            blueprintId: blueprintIdToCheck,
            name: nameToCheck,
            version: versionToCheck,
            isDeleted: false,
            NOT: { id },
          },
        });

        if (duplicate) {
          return ResponseFactory.conflict(
            "Form template with this name and version already exists for this blueprint"
          );
        }
      }

      const updated = await this.repo.update<
        FormTemplate,
        Partial<FormTemplate>
      >(
        "formTemplate",
        { id },
        {
          blueprintId: dto.blueprintId ?? existing.blueprintId,
          uiSchemaId: dto.uiSchemaId ?? existing.uiSchemaId,
          sectionIds: dto.sectionIds ?? existing.sectionIds,
          name: dto.name ?? existing.name,
          displayLabel: dto.displayLabel ?? existing.displayLabel,
          validationRules: dto.validationRules ?? existing.validationRules,
          conditionalLogic: dto.conditionalLogic ?? existing.conditionalLogic,
          version: dto.version ?? existing.version,
          isActive: dto.isActive ?? existing.isActive,
          updatedBy: "user002",
          updatedAt: new Date(),
        }
      );

      this.logger.info(
        {
          action: "UPDATE_FORM_TEMPLATE_SUCCESS",
          formTemplateId: id,
          updatedFields: dto,
        },
        "Form template updated successfully"
      );

      await this.auditHelper
        .log({
          entityId: updated.id,
          actionDesc: "UPDATE",
          sourceService: "api-engine-service",
          severity: "INFO",
          fullBeforeData: existing,
          fullAfterData: updated,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );

      return this.enrichWithRelationNames(updated);
    } catch (error) {
      this.logger.error(
        {
          action: "UPDATE_FORM_TEMPLATE_ERROR",
          formTemplateId: id,
          error: error.message,
          stack: error.stack,
        },
        "Error updating form template"
      );

      await this.auditHelper
        .log({
          actionDesc: "UPDATE",
          sourceService: "api-engine-service",
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );

      throw error;
    }
  }

  async deleteFormTemplate(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids) ? ids : [ids];

      const existing = await this.repo.findAll<FormTemplate>("formTemplate", {
        where: {
          id: { in: idArray },
          isDeleted: false,
        },
      });

      if (!existing.length) {
        return ResponseFactory.notFound(
          "No active form templates found for the given IDs."
        );
      }

      const foundIds = existing.map((template) => template.id);
      const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn(
          {
            action: "DELETE_FORM_TEMPLATE_PARTIAL_NOT_FOUND",
            notFoundIds,
          },
          `Some form templates not found: ${notFoundIds.join(", ")}`
        );

        return ResponseFactory.notFound(
          `Form templates with IDs ${notFoundIds.join(", ")} not found or already deleted`
        );
      }

      await this.repo.updateMany(
        "formTemplate",
        { id: { in: foundIds } },
        {
          isDeleted: true,
          updatedAt: new Date(),
        }
      );

      this.logger.info(
        {
          action: "DELETE_FORM_TEMPLATE_SUCCESS",
          deletedIds: foundIds,
        },
        "Form template(s) soft deleted successfully"
      );

      await this.auditHelper
        .log({
          entityId: foundIds.join(","),
          actionDesc: "DELETE",
          sourceService: "api-engine-service",
          severity: "INFO",
          metadata: { deletedIds: foundIds },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );
    } catch (error) {
      await this.auditHelper
        .log({
          actionDesc: "DELETE",
          sourceService: "api-engine-service",
          severity: "ERROR",
          metadata: { error: error.message },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );

      throw error;
    }
  }

  private async enrichWithRelationNames(
    formTemplate: FormTemplate
  ): Promise<any> {
    try {
      const [blueprint, uiSchema] = await Promise.all([
        this.prisma.formBlueprint.findFirst({
          where: { id: formTemplate.blueprintId, isDeleted: false },
        }),
        this.prisma.formUiSchema.findFirst({
          where: { id: formTemplate.uiSchemaId, isDeleted: false },
        }),
      ]);

      return {
        ...formTemplate,
        blueprintVersion: blueprint?.version || null,
        uiSchemaVersion: uiSchema?.version || null,
      };
    } catch (error) {
      this.logger.warn(
        { action: "ENRICH_RELATION_NAMES_FAILED", error: error.message },
        "Failed to fetch relation names"
      );

      return {
        ...formTemplate,
        blueprintVersion: null,
        uiSchemaVersion: null,
      };
    }
  }
}
