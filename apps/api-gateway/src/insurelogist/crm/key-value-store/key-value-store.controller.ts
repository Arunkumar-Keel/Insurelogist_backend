import { Controller, Get, Post, Body, Patch, Param, Delete, Req, Query, Put, UseGuards } from '@nestjs/common';
import { KeyValueStoreService } from './key-value-store.service';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import { KeyValueStore } from './interface/key-value-store';
import { CreateKeyValueStoreDto, ListKeyValueStoreDto, UpdateKeyValueStoreDto } from './dto/key-value-store.dto';
import { JwtTokenGuard } from '../../../auth/guards/jwt-auth.guard';

@Controller('insurelogist')
 @ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class KeyValueStoreController {
  constructor(private readonly keyValueStoreService: KeyValueStoreService) {}

  // Create  KeyValueStore
    @Post("crm/key-value-store")
    @ApiOperation({ summary: "Create a new keyValue Store" })
    @ApiResponse({
      status: 201,
      description: ResponseMessages.KEY_VALUE.CREATE_SUCCESS,
      type: BaseResponse<KeyValueStore>,
    })
    async createKeyValueStore(
      @Body() dto: CreateKeyValueStoreDto,
      @Req() req: ExpressRequest,
    ): Promise<BaseResponse<KeyValueStore>> {
           const meta = extractMeta(req);
      const keyValue = await this.keyValueStoreService.createKeyValueStore(dto,meta);
      return ResponseFactory.created(keyValue, ResponseMessages.KEY_VALUE.CREATE_SUCCESS);
    }
  
  
    @Get("crm/key-value-store/:id")
    @ApiOperation({ summary: "Get a  Key Value Store by ID" })
    @ApiResponse({
      status: 200,
      description: ResponseMessages.KEY_VALUE.FETCH_SUCCESS,
      type: BaseResponse<KeyValueStore>,
    })
    async getKeyValueStore(
      @Param("id") id: string,
      @Req() req: ExpressRequest
  
    ): Promise<BaseResponse<KeyValueStore>> {
      const meta = extractMeta(req);
      const keyValue = await this.keyValueStoreService.getKeyValueStore(id,meta);
      return ResponseFactory.success(keyValue, ResponseMessages.KEY_VALUE.FETCH_SUCCESS);
    }
  
    // List  KeyValueStore with pagination
    @Get("crm/key-value-store")
    @ApiOperation({ summary: "List  Key Values Store with pagination" })
    @ApiResponse({
      status: 200,
      description: ResponseMessages.KEY_VALUE.FETCH_SUCCESS,
      type: BaseResponse<{ items: KeyValueStore[]; total: number }>,
    })
  
  
    async listKeyValueStoreAll(
    @Query() query: ListKeyValueStoreDto,
  ) {
    const {
      page ,
      limit ,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;
  
    const result = await this.keyValueStoreService.listKeyValueStore({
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
  
  
  
  
  
    @Put("crm/key-value-store/:id")
    @ApiOperation({ summary: "Update a  Key Value Store by ID" })
    @ApiResponse({
      status: 200,
      description: ResponseMessages.KEY_VALUE.UPDATE_SUCCESS,
      type: BaseResponse<KeyValueStore>,
    })
    async updateKeyValueStore(
      @Param("id") id: string,
      @Body() dto: UpdateKeyValueStoreDto,
      @Req() req: ExpressRequest
  
    ): Promise<BaseResponse<KeyValueStore>> {
          const meta = extractMeta(req);
      const updated = await this.keyValueStoreService.updateKeyValueStore({ ...dto, id },meta);
      return ResponseFactory.success(updated, ResponseMessages.KEY_VALUE.UPDATE_SUCCESS);
    }
  
    @Post("crm/key-value-store-delete")
    @ApiOperation({ summary: "Delete a  Key Value Store by ID" })
    @ApiResponse({
      status: 200,
      description: ResponseMessages.KEY_VALUE.DELETE_SUCCESS,
      type: BaseResponse<null>,
    })
    async deleteKeyValueStore(
      @Body() dto: DeleteDto,
          @Req() req: ExpressRequest
    ): Promise<BaseResponse<null>> {
          const meta = extractMeta(req);
  
      await this.keyValueStoreService.deleteKeyValueStore(dto,meta);
      return ResponseFactory.success(null, ResponseMessages.KEY_VALUE.DELETE_SUCCESS);
    }
   
}
