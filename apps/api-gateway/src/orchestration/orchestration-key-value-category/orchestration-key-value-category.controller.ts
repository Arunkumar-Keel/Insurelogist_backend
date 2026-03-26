import { Controller, Get, Post, Body, Param, Query, Put, Req, UseGuards } from '@nestjs/common';
import { OrchestrationKeyValueCategoryService } from './orchestration-key-value-category.service';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { CreateOrchestrationKeyValueCategoryDto, ListOrchestrationKeyValueCategoryFilterDto, UpdateOrchestrationKeyValueCategoryDto } from './dto/orchestration-key-value-category.dto';
import { OrchestrationKeyValueStore } from '../orchestration-key-value-store/interface/orchestration-key-value-store.interface';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@Controller()
@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class OrchestrationKeyValueCategoryController {
  constructor(private readonly orchestrationKeyValueCategoryService: OrchestrationKeyValueCategoryService) { }

  @Post("orchestration/key-value-category")
  @ApiOperation({ summary: "Create a new Api Engine Key Value Category" })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.CATEGORY.CREATE_SUCCESS,
    type: BaseResponse<CreateOrchestrationKeyValueCategoryDto>,
  })
  async createOrchestrationKeyValueCategory(
    @Body() dto: CreateOrchestrationKeyValueCategoryDto,
    @Req() req: ExpressRequest,

  ): Promise<BaseResponse<CreateOrchestrationKeyValueCategoryDto>> {
    const meta = extractMeta(req);
    const category = await this.orchestrationKeyValueCategoryService.createOrchestrationKeyValueCategory(dto, meta);
    return ResponseFactory.created(category, ResponseMessages.CATEGORY.CREATE_SUCCESS);
  }


  @Get("orchestration/key-value-category/:id")
  @ApiOperation({ summary: "Get a  Key Value Category by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.CATEGORY.CREATE_SUCCESS,
    type: BaseResponse<CreateOrchestrationKeyValueCategoryDto>,
  })
  async getOrchestrationKeyValueCategory(
    @Param("id") id: string,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<CreateOrchestrationKeyValueCategoryDto>> {
    const meta = extractMeta(req);
    const category = await this.orchestrationKeyValueCategoryService.getOrchestrationKeyValueCategory(id, meta);
    return ResponseFactory.success(category, ResponseMessages.CATEGORY.FETCH_SUCCESS);
  }

  @Get("orchestration/key-value-category")
  @ApiOperation({ summary: "List Api Engine key Values Category with filters, pagination and sort" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.CATEGORY.FETCH_SUCCESS,
    type: BaseResponse<{ items: OrchestrationKeyValueStore[]; total: number }>,
  })
  async listOrchestrationKeyValueCategory(
    @Query() query: ListOrchestrationKeyValueCategoryFilterDto
  ): Promise<BaseResponse<any>> {
    let {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;



    const result = await this.orchestrationKeyValueCategoryService.listOrchestrationKeyValueCategory({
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


  @Put("orchestration/key-value-category/:id")
  @ApiOperation({ summary: "Update a Api Engine Key Value Category  by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.CATEGORY.UPDATE_SUCCESS,
    type: BaseResponse<UpdateOrchestrationKeyValueCategoryDto>,
  })
  async updateApiEngineKeyValueCategory(
    @Param("id") id: string,
    @Body() dto: UpdateOrchestrationKeyValueCategoryDto,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<UpdateOrchestrationKeyValueCategoryDto>> {
    const meta = extractMeta(req);

    const updatedApiEngineKeyValueCategory = await this.orchestrationKeyValueCategoryService.updateOrchestrationKeyValueCategory({
      ...dto,
      id: id,
    }, meta);

    return ResponseFactory.success<UpdateOrchestrationKeyValueCategoryDto>(
      updatedApiEngineKeyValueCategory,
      ResponseMessages.CATEGORY.UPDATE_SUCCESS
    );
  }

  @Post("orchestration/key-value-category-delete")
  @ApiOperation({ summary: "Delete a Api Engine Key Value Category by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.CATEGORY.DELETE_SUCCESS,
    type: BaseResponse<null>,
  })
  async deleteOrchestrationKeyValueCategory(@Body() dto: DeleteDto, @Req() req: ExpressRequest
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);

    await this.orchestrationKeyValueCategoryService.deleteOrchestrationKeyValueCategory(dto, meta);

    return ResponseFactory.success(null, ResponseMessages.CATEGORY.DELETE_SUCCESS);
  }

}
