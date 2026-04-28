import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Put,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { MotorKeyValueStoreService } from "./motor-key-value-store.service";
import { ApiBearerAuth, ApiOperation, ApiResponse } from "@nestjs/swagger";
import { BaseResponse, ResponseFactory } from "@app/shared";
import {
  SearchCategoryDto,
  CreateMotorKeyValueStoreDto,
  ListMotorKeyValueStoreDto,
  UpdateMotorKeyValueStoreDto,
} from "./dto/motor-key-value-store.dto";
import { KeyValueStore } from "./interface/key-value-store.interface";
import { ResponseMessages } from "@app/shared/utils/response-messages";
import { DeleteDto } from "@app/shared/dtos/pagination.dto";
import type { Request as ExpressRequest } from "express";
import { extractMeta } from "@app/shared/utils/request-meta.util";
import { JwtTokenGuard } from "../../auth/guards/jwt-auth.guard";

@Controller("reference")
export class MotorKeyValueStoreController {
  constructor(
    private readonly motorKeyValueStoreService: MotorKeyValueStoreService,
  ) {}

  // Create KeyValueStore
  @ApiBearerAuth("access-token")
  @UseGuards(JwtTokenGuard)
  @Post("motor/key-value-store")
  @ApiOperation({ summary: "Create a new keyValue Store" })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.KEY_VALUE.CREATE_SUCCESS,
    type: BaseResponse<KeyValueStore>,
  })
  async createKeyValueStore(
    @Body() dto: CreateMotorKeyValueStoreDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<KeyValueStore>> {
    const meta = extractMeta(req);
    const keyValue = await this.motorKeyValueStoreService.createKeyValueStore(
      dto,
      meta,
    );
    return ResponseFactory.created(
      keyValue,
      ResponseMessages.KEY_VALUE.CREATE_SUCCESS,
    );
  }

  // Get KeyValueStore by ID

  @Get("motor/key-value-store/:id")
  @ApiOperation({ summary: "Get a Key Value Store by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.KEY_VALUE.FETCH_SUCCESS,
    type: BaseResponse<KeyValueStore>,
  })
  async getKeyValueStore(
    @Param("id") id: string,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<KeyValueStore>> {
    const meta = extractMeta(req);
    const keyValue = await this.motorKeyValueStoreService.getKeyValueStore(
      id,
      meta,
    );
    return ResponseFactory.success(
      keyValue,
      ResponseMessages.KEY_VALUE.FETCH_SUCCESS,
    );
  }

  // List KeyValueStore with pagination
  @Get("motor/key-value-store")
  @ApiOperation({ summary: "List Key Values Store with pagination" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.KEY_VALUE.CREATE_SUCCESS,
    type: BaseResponse<{ items: KeyValueStore[]; total: number }>,
  })
  async listKeyValueStorePaginated(@Query() query: ListMotorKeyValueStoreDto) {
    const {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;

   
    

    const result =
      await this.motorKeyValueStoreService.listKeyValueStorePaginated({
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
      currentPage = page,
      totalPages = Math.ceil(total / (limit || 0)),
    } = result;

    return ResponseFactory.success(
      { items, total, page: currentPage, limit, totalPages },
      ResponseMessages.KEY_VALUE.FETCH_SUCCESS,
    );
  }

  // Update KeyValueStore
  @ApiBearerAuth("access-token")
  @UseGuards(JwtTokenGuard)
  @Put("motor/key-value-store/:id")
  @ApiOperation({ summary: "Update a Key Value Store by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.KEY_VALUE.UPDATE_SUCCESS,
    type: BaseResponse<KeyValueStore>,
  })
  async updateKeyValueStore(
    @Param("id") id: string,
    @Body() dto: UpdateMotorKeyValueStoreDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<KeyValueStore>> {
    const meta = extractMeta(req);
    const updated = await this.motorKeyValueStoreService.updateKeyValueStore(
      { ...dto, id },
      meta,
    );
    return ResponseFactory.success(
      updated,
      ResponseMessages.KEY_VALUE.UPDATE_SUCCESS,
    );
  }

  // Delete KeyValueStore
  @ApiBearerAuth("access-token")
  @UseGuards(JwtTokenGuard)
  @Post("motor/key-value-store-delete")
  @ApiOperation({ summary: "Delete a Key Value Store by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.KEY_VALUE.DELETE_SUCCESS,
    type: BaseResponse<null>,
  })
  async deleteKeyValueStore(
    @Body() dto: DeleteDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.motorKeyValueStoreService.deleteKeyValueStore(dto, meta);
    return ResponseFactory.success(
      null,
      ResponseMessages.KEY_VALUE.DELETE_SUCCESS,
    );
  }

  // KeyValueStore Search
  @Post("motor/key-value-store-search")
  @ApiOperation({ summary: "Search Key Values" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.KEY_VALUE.CREATE_SUCCESS,
    type: BaseResponse<{ items: SearchCategoryDto[]; total: number }>,
  })
  async keyValueStoreSearch(
    @Body() searchDto: SearchCategoryDto,
  ): Promise<BaseResponse<{ items: SearchCategoryDto[]; total: number }>> {
    const result =
      await this.motorKeyValueStoreService.keyValueStoreSearch(searchDto);
    return ResponseFactory.success(
      result,
      ResponseMessages.KEY_VALUE.CREATE_SUCCESS,
    );
  }
}
