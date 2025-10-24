import { Controller, Get, Post, Body, Param, Put, Query } from '@nestjs/common';
import { MotorKeyValueCategoryService } from './motor-key-value-category.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateKeyValueCategoryDto, ListCategoryFilterDto, UpdateKeyValueCategoryDto } from './dto/motor-key-value-category.dto';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { CategorykeyValue } from '../interfaces/motor-category-key-value.interface';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

@Controller("reference")
export class MotorKeyValueCategoryController {
  constructor(private readonly motorKeyValueCategoryService: MotorKeyValueCategoryService) { }


  @Post("motor/key-value-category")
  @ApiOperation({ summary: "Create a new category" })
  @ApiResponse({
    status: 201,
    description: "category created successfully",
    type: BaseResponse<CreateKeyValueCategoryDto>,
  })
  async createCategory(
    @Body() dto: CreateKeyValueCategoryDto
  ): Promise<BaseResponse<CategorykeyValue>> {
    const category: CategorykeyValue = await this.motorKeyValueCategoryService.createCategory(dto);
    return ResponseFactory.created(category, ResponseMessages.CATEGORY.CREATE_SUCCESS);
  }



  @Get("motor/key-value-category/:id")
  @ApiOperation({ summary: "Get a Category Key Value  by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.CATEGORY.FETCH_SUCCESS,
    type: BaseResponse<CreateKeyValueCategoryDto>,
  })
  async getCategoryKeyValue(
    @Param("id") id: string
  ): Promise<BaseResponse<CreateKeyValueCategoryDto>> {
    const category = await this.motorKeyValueCategoryService.getCategoryKeyValue(id);
    return ResponseFactory.success(category, ResponseMessages.CATEGORY.FETCH_SUCCESS);
  }

  @Get("motor/key-value-category")
  @ApiOperation({ summary: "List Category key Values with filters, pagination and sort" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.CATEGORY.FETCH_SUCCESS,
    type: BaseResponse<{ items: CreateKeyValueCategoryDto[]; total: number }>,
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


  @Put("motor/key-value-category/:id")
  @ApiOperation({ summary: "Update a Category Key Value by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.CATEGORY.UPDATE_SUCCESS,
    type: BaseResponse<UpdateKeyValueCategoryDto>,
  })
  async updateCategoryKeyValue(
    @Param("id") id: string,
    @Body() dto: UpdateKeyValueCategoryDto
  ): Promise<BaseResponse<UpdateKeyValueCategoryDto>> {
    const updatedCategoryKeyValue = await this.motorKeyValueCategoryService.updateCategoryKeyValue({
      ...dto,
      id: id,
    });

    return ResponseFactory.success<UpdateKeyValueCategoryDto>(
      updatedCategoryKeyValue,
      ResponseMessages.CATEGORY.UPDATE_SUCCESS
    );
  }


  @Post("motor/key-value-category-delete")
  @ApiOperation({ summary: "Delete a Category Key Value by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.CATEGORY.DELETE_SUCCESS,
    type: BaseResponse<null>,
  })
  async deleteCategoryKeyValue(@Body() dto: DeleteDto): Promise<BaseResponse<null>> {
    await this.motorKeyValueCategoryService.deleteCategoryValue(dto);

    return ResponseFactory.success(null, ResponseMessages.CATEGORY.DELETE_SUCCESS);
  }


}
