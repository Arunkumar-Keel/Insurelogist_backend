import { Inject, Injectable } from "@nestjs/common";
import { RpcException } from "@nestjs/microservices";
import { PrismaService } from "../../prisma/prisma.service";
import {
  CreateInsurerBankBranchDto,
  UpdateInsurerBankBranchDto,
} from "../model/dtos/insurer-bank-branch.dto";
import { ResponseFactory } from "@app/shared";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";

@Injectable()
export class InsurerBankBranchService {
  private readonly repo: RepositoryService;

  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
    @Inject("LOGGER") private readonly logger: Logger
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async createBankBranch(dto: CreateInsurerBankBranchDto, meta?: any) {
    try {
      // Validate iBankId and check if gInsurerId matches
      const insurerBank: any = await this.repo.findUnique("insurerBank", {
        where: { id: dto.iBankId, isDeleted: false },
      });

      if (!insurerBank) {
        throw ResponseFactory.notFound(
          `Insurer Bank with ID ${dto.iBankId} not found`
        );
      }


      const [gInsurer, gBranch] = await Promise.all([
        this.grpcValidator.verify(
          "masters",
          "GetInsurer",
          { id: dto.gInsurerId },
          "insurer master",
          { returnData: true }
        ),
        this.grpcValidator.verify(
          "masters",
          "GetBranch",
          { id: dto.gBankBranchId },
          "General Bank Branch",
          { returnData: true }
        ),
      ]);
      const duplicate: any = await this.repo.findFirst("insurerBankBranch", {
        gInsurerId: dto.gInsurerId,
        isDeleted: false,
        OR: [
          { gBankBranchId: dto.gBankBranchId },
          { code: dto.code },
          { name: dto.name },
          ...(dto.branchCode ? [{ branchCode: dto.branchCode }] : []),
        ],
      });

      if (duplicate) {
        if (duplicate.gBankBranchId === dto.gBankBranchId) {
          throw ResponseFactory.conflict(
            "Bank branch already mapped to this insurer"
          );
        }

        if (duplicate.code === dto.code) {
          throw ResponseFactory.conflict(
            "Branch code already exists for this insurer"
          );
        }

        if (
          duplicate.name?.trim().toLowerCase() ===
          dto.name?.trim().toLowerCase()
        ) {
          throw ResponseFactory.conflict(
            "Branch name already exists for this insurer"
          );
        }

        if (
          dto.branchCode &&
          duplicate.branchCode === dto.branchCode
        ) {
          throw ResponseFactory.conflict(
            "Branch IFSC / branchCode already exists for this insurer"
          );
        }
      }

      const create: any = await this.repo.create("insurerBankBranch", {
        gInsurerId: dto.gInsurerId,
        gBankBranchId: dto.gBankBranchId,
        code: dto.code,
        name: dto.name,
        branchCode: dto.branchCode,
        iBankId: dto.iBankId,
        isActive: dto.isActive ?? true,
        isDeleted: false,
        createdBy: dto.createdBy,
      });
      await this.auditHelper
        .log({
          entityTypeId: 'insurerBankBranch',
          entityId: create.id,
          actionDesc: "CREATE",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          deltaData: create,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) => console.error("Audit log failed", err));

      return ResponseFactory.created(
        {
          ...create,
          gInsurerName: gInsurer.companyName || null,
          gBankBranchName: gBranch?.branch?.branch?.name || null,
          iBankName: insurerBank?.name || null,
        },
        "Bank branch created successfully"
      );

    } catch (error) {
      if (error instanceof RpcException) {
        throw error;
      }
      await this.auditHelper
        .log({
          entityTypeId: 'insurerBankBranch',
          actionDesc: "CREATE",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) => console.error("Audit log failed", err));

      ResponseFactory.internalError(
        `Failed to create bank branch: ${error.message}`
      );
    }
  }

  async getBankBranch(id: string, meta?: any) {
    try {
      const bankBranch = await this.repo.findUnique("insurerBankBranch", {
        where: { id, isDeleted: false },
      });

      if (!bankBranch) {
        throw ResponseFactory.notFound(`Bank Branch with ID ${id} not found`);
      }

      const enriched = await this.enrichWithNames(bankBranch);
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerBankBranch',
          entityId: bankBranch.id,
          actionDesc: "VIEW",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          deltaData: enriched,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
          .catch((err) => console.error("Audit log failed", err));
      }
      return enriched

    } catch (error) {
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'insurerBankBranch',
          entityId: id,
          actionDesc: "VIEW",
          sourceService: "motor-insurance-svc",
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
          .catch((err) => console.error("Audit log failed", err));
      }
      throw error
    }
  }

  async updateBankBranch(id: string, dto: UpdateInsurerBankBranchDto, meta?: any) {
    const existing: any = await this.repo.findUnique("insurerBankBranch", {
      where: { id, isDeleted: false },
    });

    if (!existing) {
      throw ResponseFactory.notFound(`Bank Branch with ID ${id} not found`);
    }

    try {
      // Validate iBankId and gInsurerId relationship if either is being updated
      const iBankIdToCheck = dto.iBankId ?? existing?.iBankId;
      const gInsurerIdToCheck = dto.gInsurerId ?? existing?.gInsurerId;

      const insurerBank: any = await this.repo.findUnique("insurerBank", {
        where: { id: iBankIdToCheck, isDeleted: false },
      });

      if (!insurerBank) {
        throw ResponseFactory.notFound(
          `Insurer Bank with ID ${iBankIdToCheck} not found`
        );
      }

      if (insurerBank?.gInsurerId !== gInsurerIdToCheck) {
        ResponseFactory.validationError(
          [
            {
              code: "INSURER_MISMATCH",
              message: `gInsurerId ${gInsurerIdToCheck} does not match with the insurerId ${insurerBank?.gInsurerId} of the selected Insurer Bank`,
              field: "gInsurerId",
            },
          ],
          "Validation failed: Insurer ID mismatch"
        );
      }

      // Validate if fields are being updated
      if (dto.gInsurerId) {
        await this.grpcValidator.verify(
          "masters",
          "GetInsurer",
          { id: dto.gInsurerId },
          "insurer master",
          { returnData: true }
        );
      }

      if (dto.gBankBranchId) {
        await this.grpcValidator.verify(
          "masters",
          "GetBranch",
          { id: dto.gBankBranchId },
          "General Bank Branch",
          { returnData: true }
        );
      }

      const updated = await this.repo.update(
        "insurerBankBranch",
        { id },
        {
          gInsurerId: dto.gInsurerId ?? existing?.gInsurerId,
          gBankBranchId: dto.gBankBranchId ?? existing?.gBankBranchId,
          code: dto.code ?? existing?.code,
          name: dto.name ?? existing?.name,
          branchCode: dto.branchCode ?? existing?.branchCode,
          iBankId: dto.iBankId ?? existing?.iBankId,
          isActive: dto.isActive ?? existing?.isActive,
          updatedBy: dto.updatedBy,
          updatedAt: new Date(),
        }
      );

      const enriched = await this.enrichWithNames(updated);
      await this.auditHelper
        .log({
          entityTypeId: 'insurerBankBranch',
          entityId: updated.id,
          actionDesc: "UPDATE",
          sourceService: "motor-insurance-svc",
          severity: "INFO",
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
        .catch((err) => console.error("Audit log failed", err));

      return ResponseFactory.success(
        enriched,
        "Bank branch updated successfully"
      );
    } catch (error) {
      await this.auditHelper
        .log({
          entityTypeId: 'insurerBankBranch',
          entityId: id,
          actionDesc: "UPDATE",
          sourceService: "motor-insurance-svc",
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) => console.error("Audit log failed", err));

      if (error instanceof RpcException) {
        throw error;
      }
      ResponseFactory.internalError(
        `Failed to update bank branch: ${error.message}`
      );
    }
  }

  async listBankBranches(filters: {
    page: number;
    limit: number;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    isActive?: boolean;
    dropdown?: boolean;
    gInsurerId?: string;
    gBankBranchId?: string;
    iBankId?: string;
    code?: string;
    name?: string;
    branchCode?: string;
  }) {
    try {
      const {
        page,
        limit,
        searchTerm,
        sortBy = "createdAt",
        sortOrder = "desc",
        isActive,
        dropdown = false,
        gInsurerId,
        gBankBranchId,
        iBankId,
        code,
        name,
        branchCode,
      } = filters;
      const skip = (page - 1) * limit;

      const allowedSortFields = [
        "name",
        "code",
        "branchCode",
        "createdAt",
        "updatedAt",
      ];
      const orderField = allowedSortFields.includes(sortBy)
        ? sortBy
        : "createdAt";
      const orderDirection = sortOrder === "asc" ? "asc" : "desc";

      const where: any = { isDeleted: false };

      if (isActive !== undefined) where.isActive = isActive;
      if (gInsurerId) where.gInsurerId = gInsurerId;
      if (gBankBranchId) where.gBankBranchId = gBankBranchId;
      if (iBankId) where.iBankId = iBankId;
      if (code) where.code = { contains: code, mode: "insensitive" };
      if (name) where.name = { contains: name, mode: "insensitive" };
      if (branchCode)
        where.branchCode = { contains: branchCode, mode: "insensitive" };

      if (searchTerm) {
        where.OR = [
          { name: { contains: searchTerm, mode: "insensitive" } },
          { code: { contains: searchTerm, mode: "insensitive" } },
          { branchCode: { contains: searchTerm, mode: "insensitive" } },
        ];
      }

      const [items, totalItems]: any = await Promise.all([
        dropdown
          ? this.repo.findAll("insurerBankBranch", {
            skip,
            take: limit,
            where,
            orderBy: { [orderField]: orderDirection },
            select: {
              id: true,
              gInsurerId: true,
              gBankBranchId: true,
              code: true,
              name: true,
              branchCode: true,
              iBankId: true,
              insurerBank: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          })
          : this.repo.findAll("insurerBankBranch", {
            skip,
            take: limit,
            where,
            orderBy: { [orderField]: orderDirection },
            include: {
              insurerBank: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          }),
        this.repo.count("insurerBankBranch", where),
      ]);

      // Enrich items with names if not dropdown
      const enrichedItems = dropdown
        ? items.map((item) => ({
          id: item.id,
          gInsurerId: item.gInsurerId,
          gBankBranchId: item.gBankBranchId,
          code: item.code,
          name: item.name,
          branchCode: item.branchCode,
          iBankId: item.iBankId,
          iBankName: item.insurerBank?.name || null,
        }))
        : await Promise.all(
          items.map((item) =>
            this.enrichWithNames({
              ...item,
              iBankName: item.insurerBank?.name || null,
            })
          )
        );

      return { items: enrichedItems, totalItems };
    } catch (error) {
      ResponseFactory.internalError(
        `Failed to list bank branches: ${error.message}`
      );
    }
  }

  async deleteBankBranch(ids: string[], meta?: any) {

    const existing: any = await this.repo.findAll("insurerBankBranch", {
      where: {
        id: { in: ids },
        isDeleted: false,
      },
      select: { id: true },
    });
    const foundIds = existing.map((item) => item.id);

    if (existing.length !== ids.length) {
      const notFoundIds = ids.filter((id) => !foundIds.includes(id));
      throw ResponseFactory.notFound(
        `Bank Branch(es) with ID(s) ${notFoundIds.join(", ")} not found or already deleted`
      );
    }

    try {
      await this.repo.updateMany(
        "insurerBankBranch",
        { id: { in: ids } },
        {
          isDeleted: true,
          deletedAt: new Date(),
        }
      );
      await this.auditHelper
        .log({
          entityTypeId: 'insurerBankBranch',
          entityId: foundIds.join(','),
          actionDesc: 'DELETE',
          sourceService: "motor-insurance-svc",
          severity: "INFO",
          deltaData: { deletedIds: foundIds },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) => console.error("Audit log failed", err));

      return { deleted: ids.length, ids };
    } catch (error) {
      await this.auditHelper
        .log({
          entityTypeId: 'insurerBankBranch',
          entityId: Array.isArray(ids) ? ids.join(",") : ids,
          actionDesc: "DELETE",
          sourceService: "motor-insurance-svc",
          severity: "ERROR",
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) => console.error("Audit log failed", err));

      ResponseFactory.internalError(
        `Failed to delete bank branches: ${error.message}`
      );
    }
  }

  private async enrichWithNames(bankBranch: any) {
    try {
      const [gInsurer, gBranch] = await Promise.all([
        this.grpcValidator
          .verify(
            "masters",
            "GetInsurer",
            { id: bankBranch.gInsurerId },
            "insurer master",
            { returnData: true }
          )
          .catch(() => null),
        this.grpcValidator
          .verify(
            "masters",
            "GetBranch",
            { id: bankBranch.gBankBranchId },
            "General Bank Branch",
            { returnData: true }
          )
          .catch(() => null),
      ]);

      // Get iBankName if not already included
      let iBankName = bankBranch.iBankName || null;
      if (!iBankName && bankBranch.iBankId) {
        const insurerBank: any = await this.repo
          .findUnique("insurerBank", {
            where: { id: bankBranch.iBankId, isDeleted: false },
            select: { name: true },
          })
          .catch(() => null);
        iBankName = insurerBank?.name || null;
      }

      return {
        ...bankBranch,
        gInsurerName: gInsurer?.companyName || null,
        gBankBranchName: gBranch?.branch?.branch?.name || null,
        iBankName,
      };
    } catch (error) {
      return {
        ...bankBranch,
        gInsurerName: null,
        gBankBranchName: null,
        iBankName: null,
      };
    }
  }



}
