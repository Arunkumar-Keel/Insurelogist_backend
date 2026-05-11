import { Controller } from "@nestjs/common";
import { GeneralDiscountService } from "./general-discount.service";
import {
  CreateGeneralDiscountDto,
  UpdateGeneralDiscountDto,
} from "./dto/general-discount.dto";
import { GrpcMethod } from "@nestjs/microservices";

@Controller("general-discount")
export class GeneralDiscountController {
  constructor(
    private readonly generalDiscountService: GeneralDiscountService,
  ) {}

  @GrpcMethod("MasterManagementService", "CreateGeneralDiscount")
  async createGeneralDiscount(data: CreateGeneralDiscountDto & { meta?: any }) {
    const discount =
      await this.generalDiscountService.createGeneralDiscount(data);
    return { discount };
  }

  @GrpcMethod("MasterManagementService", "GetGeneralDiscount")
  async getGeneralDiscount(payload: { id: string; meta?: any }) {
    const { id, meta } = payload;
    const discount = await this.generalDiscountService.getGeneralDiscount(
      id,
      meta,
    );
    return { discount };
  }

  @GrpcMethod("MasterManagementService", "ListGeneralDiscount")
  async listGeneralDiscount(data: {
    page?: number;
    limit?: number;
    active?: boolean;
    productId?: string;
    createdBy?: string;
    updatedBy?: string;
    deleted?: boolean;
    name?: string;
    description?: string;
    autoApply?: boolean;
    mandatory?: boolean;
    policyTypeId?: string;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    dropdown?: boolean;
    motorCategoryId: string;
  }): Promise<{
    items: any[];
    total: number;
    currentPage: number;
    totalPages: number;
  }> {
    const {
      page = 0,
      limit = 0,
      sortBy = "createdAt",
      sortOrder = "desc",
      dropdown = false,
      searchTerm,
      ...filters
    } = data;

    // Remove undefined values from filters
    const cleanFilters: Record<string, any> = {};
    Object.keys(filters).forEach((key) => {
      if (filters[key as keyof typeof filters] !== undefined) {
        cleanFilters[key] = filters[key as keyof typeof filters];
      }
    });

    const result = await this.generalDiscountService.listGeneralDiscounts({
      page,
      limit,
      filters: cleanFilters,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
    });

    return {
      items: result.items || [],
      total: result.total || 0,
      currentPage: result.currentPage || page,
      totalPages: result.totalPages || Math.ceil((result.total || 0) / limit),
    };
  }

  @GrpcMethod("MasterManagementService", "UpdateGeneralDiscount")
  async updateGeneralDiscount(
    data: { id: string; meta?: any } & UpdateGeneralDiscountDto,
  ) {
    const { id, meta, ...dto } = data;
    const discount = await this.generalDiscountService.updateGeneralDiscount(
      id,
      dto,
      meta,
    );
    return { discount };
  }
  @GrpcMethod("MasterManagementService", "DeleteGeneralDiscount")
  async deleteGeneralDiscount(data: { ids: string[]; meta?: any }) {
    await this.generalDiscountService.deleteGeneralDiscount(
      data.ids,
      data.meta,
    );
    return {};
  }
}
