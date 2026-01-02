import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import {
  CreateInsurerBankDto,
  UpdateInsurerBankDto,
} from "../model/dtos/insurer-bank.dto";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { ResponseFactory } from "@app/shared";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { safe } from "@app/shared/utils/safe-execute";

@Injectable()
export class InsurerBankService {
  private readonly repo: RepositoryService;

  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async createBank(dto: CreateInsurerBankDto) {
    const [insurer, bank] = await Promise.all([
      this.grpcValidator.verify(
        "masters",
        "GetInsurer",
        { id: dto.gInsurerId },
        "insurer master",
        { returnData: true }
      ),
      this.grpcValidator.verify(
        "masters",
        "GetGeneralBank",
        { id: dto.gBankId },
        "General Bank",
        { returnData: true }
      ),
    ]);

    const create: any = await this.repo.create("insurerBank", {
      gInsurerId: dto.gInsurerId,
      gBankId: dto.gBankId,
      code: dto.code,
      name: dto.name,
      isActive: dto.isActive ?? true,
      createdBy: dto.createdBy,
    });

    return {
      ...create,
      gInsurerName: insurer?.companyName || null,
      gBankName: bank?.name || null,
    };
  }

  async getBank(id: string) {
    const bank: any = await this.repo.findUnique("insurerBank", {
      where: { id, isDeleted: false },
    });
    if (!bank) return ResponseFactory.notFound(`Bank with ID ${id} not found`);

    const [insurer, generalBank] = await Promise.all([
      bank.gInsurerId ? safe(this.grpcValidator.verify(
        "masters",
        "GetInsurer",
        { id: bank.gInsurerId },
        "insurer master",
        { returnData: true }
      )) : null,
      bank.gBankId ? safe(this.grpcValidator.verify(
        "masters",
        "GetGeneralBank",
        { id: bank.gBankId },
        "General Bank",
        { returnData: true }
      )) : null,
    ]);
    if (!insurer?.companyName) {
      return ResponseFactory.notFound(`Bank with ID ${id} not found`);
    }
     if (!generalBank?.name) {
      return ResponseFactory.notFound(`Bank with ID ${id} not found`);
    }
    return {
      ...bank,
      gInsurerName: insurer?.companyName || null,
      gBankName: generalBank?.name || null,
    };
  }

  async updateBank(dto: { id: string } & UpdateInsurerBankDto) {
    const existing = await this.repo.findUnique("insurerBank", {
      where: { id: dto.id, isDeleted: false },
    });
    if (!existing)
      throw ResponseFactory.notFound(`Bank with ID ${dto.id} not found`);

    const [insurer, bank] = await Promise.all([
      this.grpcValidator.verify(
        "masters",
        "GetInsurer",
        { id: dto.gInsurerId },
        "insurer master",
        { returnData: true }
      ),
      this.grpcValidator.verify(
        "masters",
        "GetGeneralBank",
        { id: dto.gBankId },
        "General Bank",
        { returnData: true }
      ),
    ]);

    const updated = await this.repo.update(
      "insurerBank",
      { id: dto.id },
      {
        gInsurerId: dto.gInsurerId,
        gBankId: dto.gBankId,
        code: dto.code,
        name: dto.name,
        isActive: dto.isActive,
        updatedBy: dto.updatedBy,
      }
    );

    return {
      ...updated,
      gInsurerName: insurer?.companyName || null,
      gBankName: bank?.name || null,
    };
  }

  // ------------------- LIST -------------------
 async listBanks(filters: {
    page: number;
    limit: number;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    isActive?: boolean;
    dropdown?: boolean;
    createdBy?: string;
    updatedBy?: string;
    gInsurerId?: string;
    gBankId?: string;
  }) {
    const {
      page = 1,
      limit = 10,
      searchTerm,
      sortBy = "createdAt",
      sortOrder = "desc",
      isActive,
      dropdown = false,
      createdBy,
      updatedBy,
      gInsurerId,
      gBankId,
    } = filters;

    // Handle pagination for dropdown
    const validatedPage = Math.max(1, page);
    const validatedLimit = Math.max(1, limit);
    const skip = dropdown ? undefined : (validatedPage - 1) * validatedLimit;
    const take = dropdown ? undefined : validatedLimit;

    const allowedSortFields = ["name", "code", "createdAt", "updatedAt"];
    const orderField = allowedSortFields.includes(sortBy)
      ? sortBy
      : "createdAt";
    const orderDirection = sortOrder === "asc" ? "asc" : "desc";

    const where: any = { isDeleted: false };
    if (createdBy) where.createdBy = createdBy;
    if (updatedBy) where.updatedBy = updatedBy;
    if (gInsurerId) where.gInsurerId = gInsurerId;
    if (gBankId) where.gBankId = gBankId;
    if (isActive !== undefined) where.isActive = isActive;
    if (searchTerm) {
      where.OR = [
        { name: { contains: searchTerm, mode: "insensitive" } },
        { code: { contains: searchTerm, mode: "insensitive" } },
      ];
    }

    const selectFields = dropdown
      ? {
          id: true,
          gInsurerId: true,
          gBankId: true,
          code: true,
          name: true,
        }
      : {
          id: true,
          gInsurerId: true,
          gBankId: true,
          code: true,
          name: true,
          isActive: true,
          isDeleted: true,
          createdBy: true,
          updatedBy: true,
          createdAt: true,
          updatedAt: true,
        };

    const [items, totalItems] = await Promise.all([
      this.repo.findAll<any>("insurerBank", {
        skip,
        take,
        where,
        orderBy: { [orderField]: orderDirection },
        select: selectFields,
      }),
      dropdown ? Promise.resolve(0) : this.repo.count("insurerBank", where),
    ]);

    const enhancedItems = await Promise.all(
      items.map(async (item) => {
        try {
          const [insurer, bank] = await Promise.all([
            safe(this.grpcValidator.verify(
              "masters",
              "GetInsurer",
              { id: item.gInsurerId },
              "insurer master",
              { returnData: true }
            )),
            safe(this.grpcValidator.verify(
              "masters",
              "GetGeneralBank",
              { id: item.gBankId },
              "General Bank",
              { returnData: true }
            )),
          ]);

          // Validate that related entities exist
          if (!insurer?.companyName || !bank?.name) {
            return null;
          }

          return {
            ...item,
            gInsurerName: insurer?.companyName || null,
            gBankName: bank?.name || null,
            ...(!dropdown && {
              createdAt: item.createdAt?.toISOString() || null,
              updatedAt: item.updatedAt?.toISOString() || null,
            }),
          };
        } catch (error) {
          console.error(`Error enhancing bank item ${item.id}:`, error.message);
          return null;
        }
      })
    );

    // Filter out null items
    const validItems = enhancedItems.filter(Boolean);

    // Return appropriate response based on dropdown mode
    if (dropdown) {
      return {
        items: validItems,
        totalItems: validItems.length,
        currentPage: 1,
        limit: validItems.length,
        totalPages: 1,
      };
    }

    return {
      items: validItems,
      totalItems: totalItems as number,
      currentPage: validatedPage,
      limit: validatedLimit,
      totalPages: Math.ceil((totalItems as number) / validatedLimit),
    };
  }

  async deleteBank(ids: string[]) {
    const existing: any = await this.repo.findAll("insurerBank", {
      where: {
        id: { in: ids },
        isDeleted: false,
      },
      select: { id: true },
    });

    if (existing.length !== ids.length) {
      const foundIds = existing.map((item) => item.id);
      const notFoundIds = ids.filter((id) => !foundIds.includes(id));
      throw ResponseFactory.notFound(
        `Bank(s) with ID(s) ${notFoundIds.join(", ")} not found or already deleted`
      );
    }

    await this.prisma.insurerBank.updateMany({
      where: { id: { in: ids } },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
      },
    });

    return { deleted: ids.length, ids };
  }
}
