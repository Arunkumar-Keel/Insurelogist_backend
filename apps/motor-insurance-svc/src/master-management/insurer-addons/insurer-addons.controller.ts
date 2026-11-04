import { Controller } from "@nestjs/common";
import { GrpcMethod } from "@nestjs/microservices";
import { InsurerAddonsService } from "./insurer-addons.service";
import { CreateAddonsDto, UpdateAddonsDto } from "./dto/insurer-addon.dto";

@Controller("insurer-addons")
export class InsurerAddonsController {
  constructor(private readonly insurerAddonsService: InsurerAddonsService) {}

  @GrpcMethod("MotorInsuranceService", "CreateInsurerAddon")
  async CreateInsurerAddon(data: CreateAddonsDto & { meta?: any }) {
    const addon = await this.insurerAddonsService.CreateInsurerAddon(data);
    return { addon };
  }

  @GrpcMethod("MotorInsuranceService", "GetInsurerAddon")
  async getInsurerAddons(payload: { id: string; meta?: any }) {
    const { id, meta } = payload;

    const getById = await this.insurerAddonsService.getInsurerAddon(id, meta);
    return { addon: getById };
  }

  @GrpcMethod("MotorInsuranceService", "GetInsurerAddons")
  async getInsurerAddonByInsurer(payload: {
    gAddonId: string;
    gInsurerId: string;
    iPlanVariantId?: string;
  }) {
    const { gAddonId, gInsurerId, iPlanVariantId } = payload;
    const getById = await this.insurerAddonsService.getInsurerAddons(
      gAddonId,
      gInsurerId,
      iPlanVariantId,
    );
    return getById;
  }

  @GrpcMethod("MotorInsuranceService", "UpdateInsurerAddon")
  async updateInsurerAddons(
    data: { id: string; meta?: any } & UpdateAddonsDto,
  ) {
    const { id, meta, ...dto } = data;
    const update = await this.insurerAddonsService.updateInsurerAddon(
      id,
      dto,
      meta,
    );
    return { addon: update };
  }

  @GrpcMethod("MotorInsuranceService", "ListInsurerAddons")
  async listInsurerAddons(data: {
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    searchTerm?: string;
    dropdown?: boolean;
    isActive?: boolean;
    deleted?: boolean;
    gInsurerId?: string;
    gAddonId?: string;
    gProductId?: string;
    gSubProductId?: string;
    iPlanVariantId?: string;
    gPolicyTypeId?: string;
  }) {
    const filters: Record<string, any> = {};

    if (data.isActive !== undefined) filters.isActive = data.isActive;
    if (data.deleted !== undefined) filters.isDeleted = data.deleted;
    if (data.gInsurerId) filters.gInsurerId = data.gInsurerId;
    if (data.gAddonId) filters.gAddonId = data.gAddonId;
    if (data.gProductId) filters.gProductId = data.gProductId;
    if (data.gSubProductId) filters.gSubProductId = data.gSubProductId;
    if (data.iPlanVariantId) filters.iPlanVariantId = data.iPlanVariantId;
    if (data.gPolicyTypeId) filters.gPolicyTypeId = data.gPolicyTypeId;
    return this.insurerAddonsService.listInsurerAddons({
      page: data.page,
      limit: data.limit,
      sortBy: data.sortBy,
      sortOrder: data.sortOrder,
      searchTerm: data.searchTerm,
      dropdown: data.dropdown,
      filters,
    });
  }

  @GrpcMethod("MotorInsuranceService", "DeleteInsurerAddon")
  async deleteInsurerAddons(data: { ids: string[]; meta?: any }) {
    await this.insurerAddonsService.deleteInsurerAddons(data.ids, data.meta);
    return {};
  }
}
