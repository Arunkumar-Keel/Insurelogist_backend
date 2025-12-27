import { Inject, Injectable } from "@nestjs/common";
import {
  CreateFormSectionDto,
  UpdateFormSectionDto,
} from "../dtos/form-section.dto";
import { buildQueryOptions } from "@app/shared/utils/query-utils";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { ResponseFactory } from "@app/shared";
import { FormSection } from "../interface/form-section.interface";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";
import { PrismaService } from "../prisma-service/prisma.service";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";

@Injectable()
export class FormSectionService {
  private readonly repo: RepositoryService;

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditHelper: AuditPublisher,
    private readonly grpcValidator: DynamicGrpcValidationService,
    @Inject("LOGGER") private readonly logger: Logger
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async createFormSection(payload: { meta?: any } & CreateFormSectionDto) {
    const { meta, ...dto } = payload;
    try {
      // Validate and get product details
      const product = await this.grpcValidator.verify(
        "masters",
        "GetGeneralKeyValueStore",
        { id: dto.gProductId },
        "general product",
        { returnData: true }
      );

      const existing = await this.prisma.formSection.findFirst({
        where: {
          name: dto.name,
          gProductId: dto.gProductId,
          isDeleted: false,
        },
      });

      if (existing) {
        this.logger.warn(
          {
            action: "CREATE_FORM_SECTION_DUPLICATE",
            name: dto.name,
            gProductId: dto.gProductId,
          },
          "Form section already exists for this product"
        );
        return ResponseFactory.conflict(
          "Form section with this name already exists for the selected product"
        );
      }

      const newFormSection = await this.prisma.formSection.create({
        data: {
          name: dto.name,
          displayLabel: dto.displayLabel,
          description: dto.description,
          fieldKeys: dto.fieldKeys,
          gProductId: dto.gProductId,
          isActive: dto.isActive ?? true,
          createdBy: "user001",
        },
      });

      this.logger.info(
        { action: "CREATE_FORM_SECTION_SUCCESS", id: newFormSection.id },
        "Form section created successfully"
      );

      await this.auditHelper
        .log({
          entityId: newFormSection.id,
          actionDesc: "CREATE",
          sourceService: "master-service",
          severity: "INFO",
          fullAfterData: newFormSection,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );

      // Enrich response with product name
      return {
        ...newFormSection,
        gProductName: product?.keyName || null,
      };
    } catch (error) {
      this.logger.error(
        {
          action: "CREATE_FORM_SECTION_ERROR",
          name: dto.name,
          error: error.message,
          stack: error.stack,
        },
        "Error creating form section"
      );

      await this.auditHelper
        .log({
          actionDesc: "CREATE",
          sourceService: "master-service",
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

  async getFormSection(id: string, meta?: any) {
    try {
      const formSection = await this.repo.findFirst<FormSection>(
        "formSection",
        { id, isDeleted: false }
      );

      if (!formSection) {
        this.logger.warn(
          {
            action: "GET_FORM_SECTION_NOT_FOUND",
            formSectionId: id,
          },
          "Form section not found"
        );

        return ResponseFactory.notFound("Form section not found");
      }

      this.logger.info(
        {
          action: "GET_FORM_SECTION_SUCCESS",
          formSectionId: formSection.id,
          formSectionName: formSection.name,
        },
        "Fetched form section successfully"
      );

      await this.auditHelper
        .log({
          entityId: formSection.id,
          actionDesc: "VIEW",
          sourceService: "master-service",
          severity: "INFO",
          fullAfterData: formSection,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) =>
          this.logger.error({ action: "AUDIT_LOG_FAILED", error: err.message })
        );

      // Enrich with product name
      return this.enrichWithProductName(formSection);
    } catch (error) {
      this.logger.error(
        {
          action: "GET_FORM_SECTION_ERROR",
          formSectionId: id,
          error: error.message,
          stack: error.stack,
        },
        "Error fetching form section"
      );

      await this.auditHelper
        .log({
          actionDesc: "VIEW",
          sourceService: "master-service",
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

  async listFormSection(
    page: number = 1,
    limit: number = 10,
    filters: {
      isActive?: boolean;
      isDeleted?: boolean;
      gProductId?: string;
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
      entityName: "formSection",
      filters: enforcedFilters,
      sortBy,
      sortOrder,
      searchTerm,
      page,
      limit,
      dropdown,
      deletedField: "isDeleted",
    });

    let items: FormSection[] = [];
    let total = 0;

    if (dropdown && select) {
      items = await this.repo.findAll<FormSection>("formSection", {
        where,
        select,
        orderBy,
      });
      total = items.length;
    } else {
      items = await this.repo.findAll<FormSection>("formSection", {
        where,
        orderBy,
        take,
        skip,
      });
      total = await this.repo.count("formSection", where);
    }

    // Enrich all items with product names
    const enrichedItems = await Promise.all(
      items.map((item) => this.enrichWithProductName(item))
    );

    return {
      items: enrichedItems,
      totalItems: total,
      currentPage: dropdown ? 0 : page,
      totalPages: dropdown ? 0 : Math.ceil(total / limit),
    };
  }

  async updateFormSection(id: string, dto: UpdateFormSectionDto, meta?: any) {
    try {
      const existing = await this.repo.findFirst<FormSection>("formSection", {
        id,
        isDeleted: false,
      });

      if (!existing) {
        this.logger.warn(
          {
            action: "UPDATE_FORM_SECTION_NOT_FOUND",
            formSectionId: id,
          },
          "Form section not found for update"
        );

        return ResponseFactory.notFound("Form section not found");
      }

      // Validate product if it's being updated
      if (dto.gProductId) {
        await this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: dto.gProductId },
          "general product",
          { returnData: true }
        );
      }

      if (dto.name || dto.gProductId) {
        const nameToCheck = dto.name ?? existing.name;
        const productIdToCheck = dto.gProductId ?? existing.gProductId;

        const duplicate = await this.prisma.formSection.findFirst({
          where: {
            name: nameToCheck,
            gProductId: productIdToCheck,
            isDeleted: false,
            NOT: { id },
          },
        });

        if (duplicate) {
          this.logger.warn(
            {
              action: "UPDATE_FORM_SECTION_DUPLICATE",
              formSectionId: id,
              duplicateName: nameToCheck,
            },
            "Duplicate form section name detected"
          );

          return ResponseFactory.conflict(
            "Form section with this name already exists for the selected product"
          );
        }
      }

      const updated = await this.repo.update<FormSection, Partial<FormSection>>(
        "formSection",
        { id },
        {
          name: dto.name ?? existing.name,
          displayLabel: dto.displayLabel ?? existing.displayLabel,
          description: dto.description ?? existing.description,
          fieldKeys: dto.fieldKeys ?? existing.fieldKeys,
          gProductId: dto.gProductId ?? existing.gProductId,
          isActive: dto.isActive ?? existing.isActive,
          updatedBy: "user002",
          updatedAt: new Date(),
        }
      );

      this.logger.info(
        {
          action: "UPDATE_FORM_SECTION_SUCCESS",
          formSectionId: id,
          updatedFields: dto,
        },
        "Form section updated successfully"
      );

      await this.auditHelper
        .log({
          entityId: updated.id,
          actionDesc: "UPDATE",
          sourceService: "master-service",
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

      // Enrich with product name
      return this.enrichWithProductName(updated);
    } catch (error) {
      this.logger.error(
        {
          action: "UPDATE_FORM_SECTION_ERROR",
          formSectionId: id,
          error: error.message,
          stack: error.stack,
        },
        "Error updating form section"
      );

      await this.auditHelper
        .log({
          actionDesc: "UPDATE",
          sourceService: "master-service",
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

  async deleteFormSection(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids) ? ids : [ids];

      const existing = await this.repo.findAll<FormSection>("formSection", {
        where: {
          id: { in: idArray },
          isDeleted: false,
        },
      });

      if (!existing.length) {
        return ResponseFactory.notFound(
          "No active form sections found for the given IDs."
        );
      }

      const foundIds = existing.map((section) => section.id);
      const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        this.logger.warn(
          {
            action: "DELETE_FORM_SECTION_PARTIAL_NOT_FOUND",
            notFoundIds,
          },
          `Some form sections not found: ${notFoundIds.join(", ")}`
        );

        return ResponseFactory.notFound(
          `Form sections with IDs ${notFoundIds.join(", ")} not found or already deleted`
        );
      }

      await this.repo.updateMany(
        "formSection",
        { id: { in: foundIds } },
        {
          isDeleted: true,
          updatedAt: new Date(),
        }
      );

      this.logger.info(
        {
          action: "DELETE_FORM_SECTION_SUCCESS",
          deletedIds: foundIds,
        },
        "Form section(s) soft deleted successfully"
      );

      await this.auditHelper
        .log({
          entityId: foundIds.join(","),
          actionDesc: "DELETE",
          sourceService: "master-service",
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
          sourceService: "master-service",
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

  async searchFormSection(dto: {
    page: number;
    limit: number;
    search?: string;
    gProductId?: string;
  }) {
    const { page = 1, limit = 10, search, gProductId } = dto;
    const skip = (page - 1) * limit;
    const where: any = { isDeleted: false };

    if (gProductId) {
      where.gProductId = gProductId;
    }

    if (search && search.trim() !== "") {
      const term = search.trim();
      where.OR = [
        { name: { contains: term, mode: "insensitive" } },
        { displayLabel: { contains: term, mode: "insensitive" } },
        { description: { contains: term, mode: "insensitive" } },
      ];
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.formSection.findMany({
        skip,
        take: limit,
        where,
        orderBy: [{ name: "asc" }],
      }),
      this.prisma.formSection.count({ where }),
    ]);

    // Enrich with product names
    const enrichedItems = await Promise.all(
      items.map((item) => this.enrichWithProductName(item))
    );

    return {
      items: enrichedItems,
      total,
      page,
      limit,
    };
  }

  /**
   * Helper method to enrich form section with product name
   */
  private async enrichWithProductName(formSection: FormSection): Promise<any> {
    try {
      const product = await this.grpcValidator.verify(
        "masters",
        "GetGeneralKeyValueStore",
        { id: formSection.gProductId },
        "general product",
        { returnData: true }
      );

      return {
        ...formSection,
        gProductName: product?.keyName || null,
      };
    } catch (error) {
      this.logger.warn(
        {
          action: "ENRICH_PRODUCT_NAME_FAILED",
          gProductId: formSection.gProductId,
          error: error.message,
        },
        "Failed to fetch product name"
      );

      return {
        ...formSection,
        gProductName: null,
      };
    }
  }
}
