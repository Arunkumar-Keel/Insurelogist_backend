import { Controller, Get, Post, Body, Param, Put, Query, Req, UseGuards } from '@nestjs/common';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { OrchestrationKeyValueStore } from './interface/orchestration-key-value-store.interface';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { OrchestrationKeyValueStoreService } from './orchestration-key-value-store.service';
import { CreateOrchestrationKeyValueStoreDto, ListOrchestrationKeyValueStoreDto, UpdateOrchestrationKeyValueStoreDto } from './dto/key-value-store.dto';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';
@Controller()
@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class OrchestrationKeyValueStoreController {
  constructor(private readonly OrchestrationKeyValueStoreService: OrchestrationKeyValueStoreService) { }

  @Post("orchestration/key-value-store")
  @ApiOperation({ summary: "Create a new keyValue Store" })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.KEY_VALUE.CREATE_SUCCESS,
    type: BaseResponse<OrchestrationKeyValueStore>,
  })
 async createOrchestrationKeyValueStore(
  @Body() dto: CreateOrchestrationKeyValueStoreDto,
  @Req() req: ExpressRequest,
  
): Promise<BaseResponse<OrchestrationKeyValueStore>> {
  const meta = extractMeta(req);
  const keyValue = await this.OrchestrationKeyValueStoreService.createOrchestrationKeyValueStore(dto,meta);
  const parsedResponse = {
    ...keyValue,
    metadata: typeof keyValue.metadata === 'string'
      ? JSON.parse(keyValue.metadata)
      : keyValue.metadata,
  };

  return ResponseFactory.created(parsedResponse, ResponseMessages.KEY_VALUE.CREATE_SUCCESS);
}



  @Get("orchestration/key-value-store/:id")
  @ApiOperation({ summary: "Get a Orchestration Key Value Store by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.KEY_VALUE.FETCH_SUCCESS,
    type: BaseResponse<OrchestrationKeyValueStore>,
  })
  async getOrchestrationKeyValueStore(
    @Param("id") id: string,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<OrchestrationKeyValueStore>> {
    const meta = extractMeta(req);

    const keyValue = await this.OrchestrationKeyValueStoreService.getOrchestrationKeyValueStore(id,meta);
     const parsedResponse = {
    ...keyValue,
    metadata: typeof keyValue.metadata === 'string'
      ? JSON.parse(keyValue.metadata)
      : keyValue.metadata,
  };
    return ResponseFactory.success(parsedResponse, ResponseMessages.KEY_VALUE.FETCH_SUCCESS);
  }

  @Get("orchestration/key-value-store")
  @ApiOperation({ summary: "List Orchestration Key Values Store with pagination" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.KEY_VALUE.FETCH_SUCCESS,
    type: BaseResponse<{ items: OrchestrationKeyValueStore[]; total: number }>,
  })


  async listOrchestrationKeyValueStore(
    @Query() query: ListOrchestrationKeyValueStoreDto,
  ) {
    let {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
       isActive,
      ...filters
    } = query;

    const result = await this.OrchestrationKeyValueStoreService.listOrchestrationKeyValueStore({
      page: Number(page),
      limit: Number(limit),
      filters,
      sortBy,
      sortOrder,
      dropdown,
    });
 const parsedItems = result.items.map((item: any) => ({
      ...item,
      metadata:
        typeof item.metadata === 'string'
          ? JSON.parse(item.metadata)
          : item.metadata,
    
    }));
    const {
      items = [],
      total = 0,
      currentPage = Number(page),
    } = result;

    const totalPages = Math.ceil(total / Number(limit));

    return ResponseFactory.success(
      { items:parsedItems, total, page: currentPage, limit: Number(limit), totalPages },
      ResponseMessages.KEY_VALUE.FETCH_SUCCESS
    );
  }





  @Put("orchestration/key-value-store/:id")
  @ApiOperation({ summary: "Update a Orchestration Key Value Store by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.KEY_VALUE.UPDATE_SUCCESS,
    type: BaseResponse<OrchestrationKeyValueStore>,
  })
  async updateOrchestrationKeyValueStore(
    @Param("id") id: string,
    @Req() req: ExpressRequest,
    @Body() dto: UpdateOrchestrationKeyValueStoreDto
  ): Promise<BaseResponse<OrchestrationKeyValueStore>> {
    const meta = extractMeta(req);
    const updated = await this.OrchestrationKeyValueStoreService.updateOrchestrationKeyValueStore({ ...dto, id },meta);
    const parsedResponse = {
    ...updated,
    metadata: typeof updated.metadata === 'string'
      ? JSON.parse(updated.metadata)
      : updated.metadata,
  };

    return ResponseFactory.success(parsedResponse, ResponseMessages.KEY_VALUE.UPDATE_SUCCESS);
  }


  @Post("orchestration/key-value-store-delete")
  @ApiOperation({ summary: "Delete a Orchestration   Key Value Store by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.KEY_VALUE.DELETE_SUCCESS,
    type: BaseResponse<null>,
  })
  async deleteOrchestrationKeyValueStore(
    @Body() dto: DeleteDto,@Req() req: ExpressRequest
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.OrchestrationKeyValueStoreService.deleteOrchestrationKeyStoreCategory(dto,meta);
    return ResponseFactory.success(null, ResponseMessages.KEY_VALUE.DELETE_SUCCESS);
  }



}
