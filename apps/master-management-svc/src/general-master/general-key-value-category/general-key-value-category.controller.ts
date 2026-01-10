import { Controller} from '@nestjs/common';
import { GeneralKeyValueCategoryService } from './general-key-value-category.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateGeneralKeyValueCategoryDto,ListGeneralKeyValueCategoryDto,UpdateGeneralKeyValueCategoryDto } from './dto/general-key-value-category.dto';

@Controller("general-key-value-category")
export class GeneralKeyValueCategoryController {
  constructor(
    private readonly generalKeyValueCategoryService: GeneralKeyValueCategoryService
  ) {}

  @GrpcMethod("MasterManagementService", "CreateGeneralKeyValueCategory")
  async createGeneralKeyValueCategory(
    data: CreateGeneralKeyValueCategoryDto & { meta?: any }
  ) {
    return this.generalKeyValueCategoryService.createGeneralKeyValueCategory(
      data
    );
  }

  @GrpcMethod("MasterManagementService", "GetGeneralKeyValueCategory")
  async getGeneralKeyValueCategory(payload: { id: string; meta?: any }) {
    const { id, meta } = payload;
    const category =
      await this.generalKeyValueCategoryService.getGeneralKeyValueCategory(
        id,
        meta
      );
    return category;
  }
  @GrpcMethod("MasterManagementService", "ListGeneralKeyValueCategory")
  async listGeneralKeyValueCategory(
    payload: ListGeneralKeyValueCategoryDto
  ): Promise<{
    items: any[];
    total: number;
    page: number;
    limit: number;
    totalPages?: number;
  }> {
    const {
      page = 1,
      limit = 10,
      isActive,
      deleted,
      categoryName,
      createdBy,
      updatedBy,
      parentCategoryId,
      sortBy = "createdAt",
      sortOrder = "desc",
      searchTerm,
      dropdown = false,
    } = payload;

    const filters: Record<string, any> = {};
    if (isActive !== undefined) filters.isActive = isActive;
    if (deleted !== undefined) filters.deleted = deleted;
    if (categoryName) filters.categoryName = categoryName;
    if (createdBy) filters.createdBy = createdBy;
    if (updatedBy) filters.updatedBy = updatedBy;
    if (parentCategoryId !== undefined)
      filters.parentCategoryId = parentCategoryId;
    const result =
      await this.generalKeyValueCategoryService.listGeneralKeyValueCategory({
        page,
        limit,
        filters,
        sortBy,
        sortOrder,
        searchTerm,
        dropdown,
      });

    return {
      items: result.items,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  @GrpcMethod("MasterManagementService", "UpdateGeneralKeyValueCategory")
  async updateGeneralKeyValueCategory(
    data: { id: string; meta?: any } & UpdateGeneralKeyValueCategoryDto
  ) {
    const { id, meta, ...dto } = data;
    return this.generalKeyValueCategoryService.updateGeneralKeyValueCategory(
      id,
      dto,
      meta
    );
  }
  @GrpcMethod("MasterManagementService", "DeleteGeneralKeyValueCategory")
  async deleteGeneralkeyValueCategory(data: { ids: string[]; meta?: any }) {
    await this.generalKeyValueCategoryService.deleteGeneralkeyValueCategory(
      data.ids,
      data.meta
    );
    return {};
  }

  @GrpcMethod("MasterManagementService", "GetGeneralKeyValueCategoryProduct")
  async getGeneralKeyValueCategoryProduct(data: {
    code: string;
    maxDepth?: number;
    meta?: any;
  }) {    
    const category =
      await this.generalKeyValueCategoryService.getGeneralKeyValueCategoryProduct(
        data.code,
        data.meta,
        data.maxDepth
      );
    return category;
  }
}
