import { Controller, Get, Post, Body, Param, Put, Query } from '@nestjs/common';
import { GeneralKeyValueStoreService } from './general-key-value-store.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateGeneralKeyValueStoreDto, DeleteGeneralKeyValueStoreDto, ListGeneralKeyValueStoreDto, SearchGeneralKeyValueStoreDto, UpdateGeneralKeyValueStoreDto } from './dto/general-key-value-store.dto';
import { GeneralKeyValueStore } from './interface/general-key-value-store';

@Controller("reference")
export class GeneralKeyValueStoreController {
  constructor(private readonly generalKeyValueStoreService: GeneralKeyValueStoreService) { }


  // Create General KeyValueStore
  @Post("general/key-value-store")
  @ApiOperation({ summary: "Create a new keyValue Store" })
  @ApiResponse({
    status: 201,
    description: "General Key Value Store created successfully",
    type: BaseResponse<GeneralKeyValueStore>,
  })
  async createGeneralKeyValueStore(
    @Body() dto: CreateGeneralKeyValueStoreDto
  ): Promise<BaseResponse<GeneralKeyValueStore>> {
    const keyValue = await this.generalKeyValueStoreService.createGeneralKeyValueStore(dto);
    return ResponseFactory.created(keyValue, "KeyValueStore created successfully");
  }


  // Get KeyValueStore by ID
  @Get("general/key-value-store/:id")
  @ApiOperation({ summary: "Get a General Key Value Store by ID" })
  @ApiResponse({
    status: 200,
    description: "General Key Value Store retrieved successfully",
    type: BaseResponse<GeneralKeyValueStore>,
  })
  async getGeneralKeyValueStore(
    @Param("id") id: string
  ): Promise<BaseResponse<GeneralKeyValueStore>> {
    const keyValue = await this.generalKeyValueStoreService.getGeneralKeyValueStore(id);
    return ResponseFactory.success(keyValue, "General Key Value Store retrieved successfully");
  }

  // List General KeyValueStore with pagination
  @Get("general/key-value-store")
  @ApiOperation({ summary: "List General Key Values Store with pagination" })
  @ApiResponse({
    status: 200,
    description: "General Key Values Store retrieved successfully",
    type: BaseResponse<{ items: GeneralKeyValueStore[]; total: number }>,
  })


  async listGeneralKeyValueStoreAll(
    @Query() query: ListGeneralKeyValueStoreDto) {
    const {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;
    if (page === undefined || limit === undefined) {
      return ResponseFactory.error('Page and limit are required');
    }
    const result = await this.generalKeyValueStoreService.listGeneralKeyValueStoreAll({

      page: Number(page),
      limit: Number(limit),
      filters,
      sortBy,
      sortOrder,
      dropdown,
    });
    const { items = [], total = 0, currentPage = page, totalPages = Math.ceil(total / limit) } = result;

    return ResponseFactory.success(
      { items, total, page: currentPage, limit, totalPages },
      'General Key Values Store retrieved successfully'
    );
  }




  // Update General KeyValueStore
  @Put("general/key-value-store/:id")
  @ApiOperation({ summary: "Update a General Key Value Store by ID" })
  @ApiResponse({
    status: 200,
    description: "General Key Value Store updated successfully",
    type: BaseResponse<GeneralKeyValueStore>,
  })
  async updateGeneralKeyValueStore(
    @Param("id") id: string,
    @Body() dto: UpdateGeneralKeyValueStoreDto
  ): Promise<BaseResponse<GeneralKeyValueStore>> {
    const updated = await this.generalKeyValueStoreService.updateGeneralKeyValueStore({ ...dto, id });
    return ResponseFactory.success(updated, "General Key Value Store updated successfully");
  }

  // Delete General  KeyValueStore
  @Post("general/key-value-store-delete")
  @ApiOperation({ summary: "Delete a General  Key Value Store by ID" })
  @ApiResponse({
    status: 200,
    description: "General Key Value Store deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteGeneralKeyValueStore(
    @Body() dto: DeleteGeneralKeyValueStoreDto
  ): Promise<BaseResponse<null>> {
    await this.generalKeyValueStoreService.deleteGeneralKeyStoreCategory(dto);
    return ResponseFactory.success(null, "General Key Value Store deleted successfully");
  }
  // KeyValueStore Search
  @Post("general/key-value-store-search")
  @ApiOperation({ summary: "Create a General keyValue Search" })
  @ApiResponse({
    status: 201,
    description: "General Key Value Store Search retrieved successfully",
    type: BaseResponse<GeneralKeyValueStore>,
  })
  async GeneralkeyValueStoreSearch(
    @Body() searchDto: SearchGeneralKeyValueStoreDto,
  ): Promise<BaseResponse<{ items: SearchGeneralKeyValueStoreDto[]; total: number }>> {

    const result = await this.generalKeyValueStoreService.GeneralkeyValueStoreSearch(searchDto);
    return ResponseFactory.success(result, 'General Key Value Store Search results retrieved successfully');
  }

}
