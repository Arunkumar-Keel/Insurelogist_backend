import { Controller, Get, Post, Body, Param, Put, Query, Req, UseGuards } from '@nestjs/common';
import { HealthKeyValueCategoryService } from './health-key-value-category.service';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import {  CreateHealthKeyValueCategoryDto, ListCategoryFilterDto, UpdateHealthKeyValueCategoryDto } from './dto/category.dto';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { CategorykeyValue } from './dto/category.interface';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@Controller("reference")

export class HealthKeyValueCategoryController {
  constructor(private readonly healthKeyValueCategoryService: HealthKeyValueCategoryService) { }


  @ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
  @Post("health/key-value-category")
  @ApiOperation({ summary: "Create a new category" })
  @ApiResponse({
    status: 201,
    description: "category created successfully",
    type: BaseResponse<CreateHealthKeyValueCategoryDto>,
  })
  async createCategory(
    @Body() dto: CreateHealthKeyValueCategoryDto,
    @Req() req: ExpressRequest,

  ): Promise<BaseResponse<CategorykeyValue>> {
    const meta = extractMeta(req);
    const category: CategorykeyValue = await this.healthKeyValueCategoryService.createCategory(dto, meta);
    return ResponseFactory.created(category, ResponseMessages.CATEGORY.CREATE_SUCCESS);
  }



  @Get("health/key-value-category/:id")
  @ApiOperation({ summary: "Get a Category Key Value  by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.CATEGORY.FETCH_SUCCESS,
    type: BaseResponse<CreateHealthKeyValueCategoryDto>,
  })
  async getCategoryKeyValue(
    @Param("id") id: string,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<CreateHealthKeyValueCategoryDto>> {
    const meta = extractMeta(req);
    const category = await this.healthKeyValueCategoryService.getCategoryKeyValue(id, meta);
    return ResponseFactory.success(category, ResponseMessages.CATEGORY.FETCH_SUCCESS);
  }

  
  @Get("health/key-value-category")
  @ApiOperation({ summary: "List Category key Values with filters, pagination and sort" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.CATEGORY.FETCH_SUCCESS,
    type: BaseResponse<{ items: CreateHealthKeyValueCategoryDto[]; total: number }>,
  })
  async listCategoryValue(
    @Query() query: ListCategoryFilterDto,
  ): Promise<BaseResponse<{
    items: any[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }>> {
    const { page, limit, sortBy, sortOrder, dropdown = false, ...filters } = query;

    const result = await this.healthKeyValueCategoryService.listCategoryValue({
      page: Number(page),
      limit: Number(limit),
      filters,
      sortBy,
      sortOrder,
      dropdown,
    });

    return ResponseFactory.success(
      {
        items: result.items,
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      },
      ResponseMessages.CATEGORY.FETCH_SUCCESS
    );
  }

@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
  @Put("health/key-value-category/:id")
  @ApiOperation({ summary: "Update a Category Key Value by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.CATEGORY.UPDATE_SUCCESS,
    type: BaseResponse<UpdateHealthKeyValueCategoryDto>,
  })
  async updateCategoryKeyValue(
    @Param("id") id: string,
    @Body() dto: UpdateHealthKeyValueCategoryDto,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<UpdateHealthKeyValueCategoryDto>> {
    const meta = extractMeta(req);
    const updatedCategoryKeyValue = await this.healthKeyValueCategoryService.updateCategoryKeyValue({
      ...dto,
      id: id,
    }, meta);

    return ResponseFactory.success<UpdateHealthKeyValueCategoryDto>(
      updatedCategoryKeyValue,
      ResponseMessages.CATEGORY.UPDATE_SUCCESS
    );
  }

@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
  @Post("health/key-value-category-delete")
  @ApiOperation({ summary: "Delete a Category Key Value by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.CATEGORY.DELETE_SUCCESS,
    type: BaseResponse<null>,
  })
  async deleteCategoryKeyValue(@Body() dto: DeleteDto, @Req() req: ExpressRequest
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);

    await this.healthKeyValueCategoryService.deleteCategoryValue(dto, meta);

    return ResponseFactory.success(null, ResponseMessages.CATEGORY.DELETE_SUCCESS);
  }


}
