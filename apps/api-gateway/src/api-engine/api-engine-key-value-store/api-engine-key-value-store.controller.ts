import { Controller, Get, Post, Body, Param, Put, Query } from '@nestjs/common';
import { ApiEngineKeyValueStoreService } from './api-engine-key-value-store.service';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { CreateApiEngineKeyValueStoreDto, ListApiEngineKeyValueStoreDto, UpdateApiEngineKeyValueStoreDto } from './dto/key-value-store.dto';
import { ApiEngineKeyValueStore } from './interface/api-engine-key-value-store.interface';

@Controller('reference')
export class ApiEngineKeyValueStoreController {
  constructor(private readonly apiEngineKeyValueStoreService: ApiEngineKeyValueStoreService) { }

  @Post("api-engine/key-value-store")
  @ApiOperation({ summary: "Create a new keyValue Store" })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.KEY_VALUE.CREATE_SUCCESS,
    type: BaseResponse<ApiEngineKeyValueStore>,
  })
 async createApiEngineKeyValueStore(
  @Body() dto: CreateApiEngineKeyValueStoreDto
): Promise<BaseResponse<ApiEngineKeyValueStore>> {
  const keyValue = await this.apiEngineKeyValueStoreService.createApiEngineKeyValueStore(dto);
  const parsedResponse = {
    ...keyValue,
    // metadata: typeof keyValue.metadata === 'string'
    //   ? JSON.parse(keyValue.metadata)
    //   : keyValue.metadata,
  };

  return ResponseFactory.created(parsedResponse, ResponseMessages.KEY_VALUE.CREATE_SUCCESS);
}



  @Get("api-engine/key-value-store/:id")
  @ApiOperation({ summary: "Get a Api Engine Key Value Store by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.KEY_VALUE.FETCH_SUCCESS,
    type: BaseResponse<ApiEngineKeyValueStore>,
  })
  async getApiEngineKeyValueStore(
    @Param("id") id: string
  ): Promise<BaseResponse<ApiEngineKeyValueStore>> {
    const keyValue = await this.apiEngineKeyValueStoreService.getApiEngineKeyValueStore(id);
     const parsedResponse = {
    ...keyValue,
    metadata: typeof keyValue.metadata === 'string'
      ? JSON.parse(keyValue.metadata)
      : keyValue.metadata,
  };
    return ResponseFactory.success(parsedResponse, ResponseMessages.KEY_VALUE.FETCH_SUCCESS);
  }

  @Get("api-engine/key-value-store")
  @ApiOperation({ summary: "List Api Engine Key Values Store with pagination" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.KEY_VALUE.FETCH_SUCCESS,
    type: BaseResponse<{ items: ApiEngineKeyValueStore[]; total: number }>,
  })


  async listApiEngineKeyValueStore(
    @Query() query: ListApiEngineKeyValueStoreDto,
  ) {
    const {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;

    const result = await this.apiEngineKeyValueStoreService.listApiEngineKeyValueStore({
      page: Number(page),
      limit: Number(limit),
      filters,
      sortBy,
      sortOrder,
      dropdown,
    });

    const {
      items = [],
      total = 0,
      currentPage = Number(page),
    } = result;

    const totalPages = Math.ceil(total / Number(limit));

    return ResponseFactory.success(
      { items, total, page: currentPage, limit: Number(limit), totalPages },
      ResponseMessages.KEY_VALUE.FETCH_SUCCESS
    );
  }





  @Put("api-engine/key-value-store/:id")
  @ApiOperation({ summary: "Update a Api Engine Key Value Store by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.KEY_VALUE.UPDATE_SUCCESS,
    type: BaseResponse<ApiEngineKeyValueStore>,
  })
  async updateApiEngineKeyValueStore(
    @Param("id") id: string,
    @Body() dto: UpdateApiEngineKeyValueStoreDto
  ): Promise<BaseResponse<ApiEngineKeyValueStore>> {
    const updated = await this.apiEngineKeyValueStoreService.updateApiEngineKeyValueStore({ ...dto, id });
    const parsedResponse = {
    ...updated,
    metadata: typeof updated.metadata === 'string'
      ? JSON.parse(updated.metadata)
      : updated.metadata,
  };

    return ResponseFactory.success(parsedResponse, ResponseMessages.KEY_VALUE.UPDATE_SUCCESS);
  }


  @Post("api-engine/key-value-store-delete")
  @ApiOperation({ summary: "Delete a Api Engine  Key Value Store by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.KEY_VALUE.DELETE_SUCCESS,
    type: BaseResponse<null>,
  })
  async deleteApiEngineKeyValueStore(
    @Body() dto: DeleteDto
  ): Promise<BaseResponse<null>> {
    await this.apiEngineKeyValueStoreService.deleteApiEngineKeyStoreCategory(dto);
    return ResponseFactory.success(null, ResponseMessages.KEY_VALUE.DELETE_SUCCESS);
  }



}
