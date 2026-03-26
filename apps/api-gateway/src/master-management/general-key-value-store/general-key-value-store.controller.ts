import { Controller, Get, Post, Body, Param, Put, Query, Req, UseGuards } from '@nestjs/common';
import { GeneralKeyValueStoreService } from './general-key-value-store.service';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateGeneralKeyValueStoreDto, ListGeneralKeyValueStoreDto, SearchGeneralKeyValueStoreDto, UpdateGeneralKeyValueStoreDto } from './dto/general-key-value-store.dto';
import { GeneralKeyValueStore } from './interface/general-key-value-store';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@Controller("reference")

export class GeneralKeyValueStoreController {
  constructor(private readonly generalKeyValueStoreService: GeneralKeyValueStoreService) { }


  // Create General KeyValueStore
  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post("general/key-value-store")
  @ApiOperation({ summary: "Create a new keyValue Store" })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.KEY_VALUE.CREATE_SUCCESS,
    type: BaseResponse<GeneralKeyValueStore>,
  })
  async createGeneralKeyValueStore(
    @Body() dto: CreateGeneralKeyValueStoreDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<GeneralKeyValueStore>> {
    const meta = extractMeta(req);
    const keyValue = await this.generalKeyValueStoreService.createGeneralKeyValueStore(dto, meta);
    return ResponseFactory.created(keyValue, ResponseMessages.KEY_VALUE.CREATE_SUCCESS);
  }


  // Get KeyValueStore by ID
 
  @Get("general/key-value-store/:id")
  @ApiOperation({ summary: "Get a General Key Value Store by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.KEY_VALUE.FETCH_SUCCESS,
    type: BaseResponse<GeneralKeyValueStore>,
  })
  async getGeneralKeyValueStore(
    @Param("id") id: string,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<GeneralKeyValueStore>> {
    const meta = extractMeta(req);
    const keyValue = await this.generalKeyValueStoreService.getGeneralKeyValueStore(id, meta);
    return ResponseFactory.success(keyValue, ResponseMessages.KEY_VALUE.FETCH_SUCCESS);
  }

  // List General KeyValueStore with pagination
  @Get("general/key-value-store")
  @ApiOperation({ summary: "List General Key Values Store with pagination" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.KEY_VALUE.FETCH_SUCCESS,
    type: BaseResponse<{ items: GeneralKeyValueStore[]; total: number }>,
  })


  async listGeneralKeyValueStoreAll(
    @Query() query: ListGeneralKeyValueStoreDto,
  ) {
    const {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;

    const result = await this.generalKeyValueStoreService.listGeneralKeyValueStoreAll({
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





  // Update General KeyValueStore
  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Put("general/key-value-store/:id")
  @ApiOperation({ summary: "Update a General Key Value Store by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.KEY_VALUE.UPDATE_SUCCESS,
    type: BaseResponse<GeneralKeyValueStore>,
  })
  async updateGeneralKeyValueStore(
    @Param("id") id: string,
    @Body() dto: UpdateGeneralKeyValueStoreDto,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<GeneralKeyValueStore>> {
    const meta = extractMeta(req);
    const updated = await this.generalKeyValueStoreService.updateGeneralKeyValueStore({ ...dto, id }, meta);
    return ResponseFactory.success(updated, ResponseMessages.KEY_VALUE.UPDATE_SUCCESS);
  }

  // Delete General  KeyValueStore
  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post("general/key-value-store-delete")
  @ApiOperation({ summary: "Delete a General  Key Value Store by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.KEY_VALUE.DELETE_SUCCESS,
    type: BaseResponse<null>,
  })
  async deleteGeneralKeyValueStore(
    @Body() dto: DeleteDto,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);

    await this.generalKeyValueStoreService.deleteGeneralKeyStoreCategory(dto, meta);
    return ResponseFactory.success(null, ResponseMessages.KEY_VALUE.DELETE_SUCCESS);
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
