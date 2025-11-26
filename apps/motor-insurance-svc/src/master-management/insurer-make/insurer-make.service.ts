import { Inject, Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import {
  CreateInsurerMakeDto,
  UpdateInsurerMakeDto,
} from "../model/dtos/insurer-make.dto";
import { DynamicGrpcValidationService } from "../../../../../libs/grpc/dynamic-grpc-validation.service";
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";
import type { Logger } from "pino";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { ResponseFactory } from "@app/shared";
@Injectable()
export class InsurerMakeService {
  private readonly repo: RepositoryService;
  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly auditHelper: AuditPublisher,
    @Inject("LOGGER") private readonly logger: Logger
  ) {
                this.repo = new RepositoryService(prisma)
  }

  private async fetchGrpcNames(gInsurerId: string, mMakeId: string) {
    const [insurer, make] = await Promise.all([
      this.grpcValidator.verify(
        "masters",
        "GetInsurer",
        { id: gInsurerId },
        "insurer master",
        { returnData: true }
      ),
      this.grpcValidator.verify(
        "masters",
        "GetMake",
        { id: mMakeId },
        "vehicle make",
        { returnData: true }
      ),
    ]);

    return {
      gInsurerName: insurer?.companyName || null,
      gVehicleMake: make?.name || null,
    };
  }

  private async enrichMake(item: any) {
    if (!item) return item;
    const grpcData = await this.fetchGrpcNames(item.gInsurerId, item.mMakeId);
    return { ...item, ...grpcData };
  }

  async createMake(dto: CreateInsurerMakeDto, meta?: any) {
    try {
      const created: any = await this.repo.create("insurerMake", {
          gInsurerId: dto.gInsurerId,
          mMakeId: dto.mMakeId,
          code: dto.code,
          name: dto.name,
          isActive: dto.isActive ?? true,
          createdAt: new Date(),
      });
      this.logger.info(
        {
          action: "CREATE_MAKE_SUCCESS",
          cityId: created.id,
          name: created.name,
        },
        "Make created successfully"
      );

      await this.auditHelper
        .log({
          entityId: created.id,
          actionDesc: "CREATE",
          sourceService: "master-service",
          severity: "INFO",
          fullAfterData: created,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
        })
        .catch((err) => console.error("Audit log failed", err));

      return await this.enrichMake(created);
    } catch (error) {
      ResponseFactory.error(error.message);
    }
  }

  // 🔸 GET SINGLE
  async getMake(id: string) {
    const make = await this.repo.findUnique("insurerMake", { where: { id } });
    if (!make) ResponseFactory.notFound(`Insurer Make with ID ${id} not found`);
    return await this.enrichMake(make);
  }

  async listMakes(filters: {
    page: number;
    limit: number;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    active?: boolean;
    deleted?: boolean;
    dropdown?: boolean;
  }) {
    const {
      page,
      limit,
      searchTerm,
      sortBy = "createdAt",
      sortOrder = "desc",
      active,
      deleted = false,
      dropdown = false,
    } = filters;

    const skip = (page - 1) * limit;

    const where: any = { isDeleted: false };
    if (active !== undefined) where.isActive = active;
    if (searchTerm) where.name = { contains: searchTerm, mode: "insensitive" };

    const selectFields = dropdown
      ? { id: true, gInsurerId: true, mMakeId: true, name: true }
      : undefined;

    const [items, totalItems] = await Promise.all([
      this.repo.findAll("insurerMake", {
        skip,
        take: limit,
        where,
        orderBy: { [sortBy]: sortOrder },
        select: selectFields,
      }),
      this.repo.count("insurerMake", where),
    ]);

    const enrichedItems = await Promise.all(
      items.map((item) => this.enrichMake(item))
    );

    return {
      items: enrichedItems,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
      currentPage: page,
    };
  }

  async updateMake(id: string, dto: UpdateInsurerMakeDto) {
    const existing = await this.repo.findUnique("insurerMake", {
      where: { id },
    });
    if (!existing)
    throw  ResponseFactory.notFound(`Insurer Make with ID ${id} not found`);

    const updated = await this.prisma.insurerMake.update({
      where: { id },
      data: { ...dto, updatedAt: new Date() },
    });

    return await this.enrichMake(updated);
  }

  async deleteMake(ids: string[]) {
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
    throw   ResponseFactory.badRequest("No IDs provided for deletion");
    }
    console.log("idsssssss", ids);

    const existing: any = await this.repo.findAll("insurerMake", {
      where: { id: { in: ids } },
      select: { id: true },
    });
    console.log("existingexisting", existing);

    if (existing.length !== ids.length) {
      const foundIds = existing.map((item) => item.id);
      const notFound = ids.filter((id) => !foundIds.includes(id));
    throw  ResponseFactory.notFound(
        `Insurer Make(s) with ID(s) ${notFound.join(", ")} not found`
      );
    }

    const result = await this.repo.updateMany(
      "insurerMake",
      { id: { in: ids } },
      { isDeleted: true, deletedAt: new Date() }
    );

    return { deleted: result.count, ids };
  }
}
