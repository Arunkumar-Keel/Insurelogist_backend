import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import {
  CreateInsurerBankDto,
  UpdateInsurerBankDto,
} from "../model/dtos/insurer-bank.dto";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { ResponseFactory } from "@app/shared";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";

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
    if (!bank) throw ResponseFactory.notFound(`Bank with ID ${id} not found`);

    const [insurer, generalBank] = await Promise.all([
      this.grpcValidator.verify(
        "masters",
        "GetInsurer",
        { id: bank.gInsurerId },
        "insurer master",
        { returnData: true }
      ),
      this.grpcValidator.verify(
        "masters",
        "GetGeneralBank",
        { id: bank.gBankId },
        "General Bank",
        { returnData: true }
      ),
    ]);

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
      page,
      limit,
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

    const skip = (page - 1) * limit;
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

    const [items, totalItems]: any = await Promise.all([
      this.repo.findAll<any>("insurerBank", {
        skip,
        take: limit,
        where,
        orderBy: { [orderField]: orderDirection },
        select: selectFields,
      }),
      this.repo.count("insurerBank", where),
    ]);

    const enhancedItems = await Promise.all(
      items.map(async (item) => {
        const [insurer, bank] = await Promise.all([
          this.grpcValidator.verify(
            "masters",
            "GetInsurer",
            { id: item.gInsurerId },
            "insurer master",
            { returnData: true }
          ),
          this.grpcValidator.verify(
            "masters",
            "GetGeneralBank",
            { id: item.gBankId },
            "General Bank",
            { returnData: true }
          ),
        ]);
        return {
          ...item,
          gInsurerName: insurer?.companyName || null,
          gBankName: bank?.name || null,
        };
      })
    );

    return { items: enhancedItems, totalItems };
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
