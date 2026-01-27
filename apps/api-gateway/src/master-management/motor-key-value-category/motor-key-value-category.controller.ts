import { Controller, Get, Post, Body, Param, Put, Query, Req, UseGuards } from '@nestjs/common';
import { MotorKeyValueCategoryService } from './motor-key-value-category.service';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import {  CreateMotorKeyValueCategoryDto, ListCategoryFilterDto, UpdateMotorKeyValueCategoryDto } from './dto/motor-key-value-category.dto';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { CategorykeyValue } from '../interfaces/motor-category-key-value.interface';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@Controller("reference")

export class MotorKeyValueCategoryController {
  constructor(private readonly motorKeyValueCategoryService: MotorKeyValueCategoryService) { }


  @ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
  @Post("motor/key-value-category")
  @ApiOperation({ summary: "Create a new category" })
  @ApiResponse({
    status: 201,
    description: "category created successfully",
    type: BaseResponse<CreateMotorKeyValueCategoryDto>,
  })
  async createCategory(
    @Body() dto: CreateMotorKeyValueCategoryDto,
    @Req() req: ExpressRequest,

  ): Promise<BaseResponse<CategorykeyValue>> {
    const meta = extractMeta(req);
    const category: CategorykeyValue = await this.motorKeyValueCategoryService.createCategory(dto, meta);
    return ResponseFactory.created(category, ResponseMessages.CATEGORY.CREATE_SUCCESS);
  }



  @Get("motor/key-value-category/:id")
  @ApiOperation({ summary: "Get a Category Key Value  by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.CATEGORY.FETCH_SUCCESS,
    type: BaseResponse<CreateMotorKeyValueCategoryDto>,
  })
  async getCategoryKeyValue(
    @Param("id") id: string,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<CreateMotorKeyValueCategoryDto>> {
    const meta = extractMeta(req);
    const category = await this.motorKeyValueCategoryService.getCategoryKeyValue(id, meta);
    return ResponseFactory.success(category, ResponseMessages.CATEGORY.FETCH_SUCCESS);
  }

  
  @Get("motor/key-value-category")
  @ApiOperation({ summary: "List Category key Values with filters, pagination and sort" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.CATEGORY.FETCH_SUCCESS,
    type: BaseResponse<{ items: CreateMotorKeyValueCategoryDto[]; total: number }>,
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

    const result = await this.motorKeyValueCategoryService.listCategoryValue({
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
  @Put("motor/key-value-category/:id")
  @ApiOperation({ summary: "Update a Category Key Value by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.CATEGORY.UPDATE_SUCCESS,
    type: BaseResponse<UpdateMotorKeyValueCategoryDto>,
  })
  async updateCategoryKeyValue(
    @Param("id") id: string,
    @Body() dto: UpdateMotorKeyValueCategoryDto,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<UpdateMotorKeyValueCategoryDto>> {
    const meta = extractMeta(req);
    const updatedCategoryKeyValue = await this.motorKeyValueCategoryService.updateCategoryKeyValue({
      ...dto,
      id: id,
    }, meta);

    return ResponseFactory.success<UpdateMotorKeyValueCategoryDto>(
      updatedCategoryKeyValue,
      ResponseMessages.CATEGORY.UPDATE_SUCCESS
    );
  }

@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
  @Post("motor/key-value-category-delete")
  @ApiOperation({ summary: "Delete a Category Key Value by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.CATEGORY.DELETE_SUCCESS,
    type: BaseResponse<null>,
  })
  async deleteCategoryKeyValue(@Body() dto: DeleteDto, @Req() req: ExpressRequest
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);

    await this.motorKeyValueCategoryService.deleteCategoryValue(dto, meta);

    return ResponseFactory.success(null, ResponseMessages.CATEGORY.DELETE_SUCCESS);
  }


}
