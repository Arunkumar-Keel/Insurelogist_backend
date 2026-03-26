import { Controller, Get, Post, Body, Param, Query, Put, Req, UseGuards } from '@nestjs/common';
import { ApiengineKeyValueCategoryService } from './apiengine-key-value-category.service';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateApiEngineKeyValueCategoryDto, ListApiEngineKeyValueCategoryFilterDto, UpdateApiEngineKeyValueCategoryDto } from './dto/apiengine-key-value-category.dto';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { ApiEnginekeyValueCategory } from './interface/api-engine-key-value-category.interface';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@Controller()
@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class ApiengineKeyValueCategoryController {
  constructor(private readonly apiengineKeyValueCategoryService: ApiengineKeyValueCategoryService) { }

  @Post("api-engine/key-value-category")
  @ApiOperation({ summary: "Create a new Api Engine Key Value Category" })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.CATEGORY.CREATE_SUCCESS,
    type: BaseResponse<CreateApiEngineKeyValueCategoryDto>,
  })
  async createApiEngineKeyValueCategory(
    @Body() dto: CreateApiEngineKeyValueCategoryDto,
    @Req() req: ExpressRequest,

  ): Promise<BaseResponse<CreateApiEngineKeyValueCategoryDto>> {
    const meta = extractMeta(req);
    const category = await this.apiengineKeyValueCategoryService.createApiEngineKeyValueCategory(dto, meta);
    return ResponseFactory.created(category, ResponseMessages.CATEGORY.CREATE_SUCCESS);
  }


  @Get("api-engine/key-value-category/:id")
  @ApiOperation({ summary: "Get a  Key Value Category by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.CATEGORY.CREATE_SUCCESS,
    type: BaseResponse<CreateApiEngineKeyValueCategoryDto>,
  })
  async getApiEngineKeyValueCategory(
    @Param("id") id: string,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<CreateApiEngineKeyValueCategoryDto>> {
    const meta = extractMeta(req);
    const category = await this.apiengineKeyValueCategoryService.getApiEngineKeyValueCategory(id, meta);
    return ResponseFactory.success(category, ResponseMessages.CATEGORY.FETCH_SUCCESS);
  }

  @Get("api-engine/key-value-category")
  @ApiOperation({ summary: "List Api Engine key Values Category with filters, pagination and sort" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.CATEGORY.FETCH_SUCCESS,
    type: BaseResponse<{ items: ApiEnginekeyValueCategory[]; total: number }>,
  })
  async listApiEngineKeyValueCategory(
    @Query() query: ListApiEngineKeyValueCategoryFilterDto
  ): Promise<BaseResponse<any>> {
    let {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;



    const result = await this.apiengineKeyValueCategoryService.listApiEngineKeyValueCategory({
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
      limit: responseLimit = limit,
      totalPages = 0
    } = result;

    return ResponseFactory.success(
      { items, total, page: currentPage, limit: responseLimit, totalPages },
      ResponseMessages.CATEGORY.FETCH_SUCCESS
    );
  }


  @Put("api-engine/key-value-category/:id")
  @ApiOperation({ summary: "Update a Api Engine Key Value Category  by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.CATEGORY.UPDATE_SUCCESS,
    type: BaseResponse<UpdateApiEngineKeyValueCategoryDto>,
  })
  async updateApiEngineKeyValueCategory(
    @Param("id") id: string,
    @Body() dto: UpdateApiEngineKeyValueCategoryDto,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<UpdateApiEngineKeyValueCategoryDto>> {
    const meta = extractMeta(req);

    const updatedApiEngineKeyValueCategory = await this.apiengineKeyValueCategoryService.updateApiEngineKeyValueCategory({
      ...dto,
      id: id,
    }, meta);

    return ResponseFactory.success<UpdateApiEngineKeyValueCategoryDto>(
      updatedApiEngineKeyValueCategory,
      ResponseMessages.CATEGORY.UPDATE_SUCCESS
    );
  }

  @Post("api-engine/key-value-category-delete")
  @ApiOperation({ summary: "Delete a Api Engine Key Value Category by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.CATEGORY.DELETE_SUCCESS,
    type: BaseResponse<null>,
  })
  async deleteApiEngineKeyValueCategory(@Body() dto: DeleteDto, @Req() req: ExpressRequest
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);

    await this.apiengineKeyValueCategoryService.deleteApiEngineKeyValueCategory(dto, meta);

    return ResponseFactory.success(null, ResponseMessages.CATEGORY.DELETE_SUCCESS);
  }

}
