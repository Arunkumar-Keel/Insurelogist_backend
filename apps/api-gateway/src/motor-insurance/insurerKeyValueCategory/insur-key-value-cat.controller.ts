import { BaseResponse, ResponseFactory } from '@app/shared';
import { Controller, Get, Post, Put, Body, Query, Param } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { InsuranceKeyValueCatService } from './insur-key-value-cat.service';
import { PaginationDto } from '../../master-management/dtos/pagination.dto';
import { CreateInsurerKeyValueCategoryDto, DeleteInskeyValueCateg, InsurerKeyValueCatListDto, UpdateInsurerKeyValueCategoryDto } from '../dtos/insurer-key-value-category.dto';
import { InsurerKeyValueCategory } from '../interfaces/insurer-key-value-category.interface';

@ApiTags("Insurer-Key-Value-Category")
@Controller("reference/motor/insurer/key-value-category")
export class InsuranceKeyValueCatController {
  constructor(private readonly keyValueCat: InsuranceKeyValueCatService) {}

  @Post()
  @ApiOperation({ summary: "Create a new Insurer Key Value Category" })
  @ApiResponse({
    status: 201,
    description: "Category created successfully",
    type: BaseResponse<CreateInsurerKeyValueCategoryDto>,
  })
  async createInsCategory(
    @Body() dto: CreateInsurerKeyValueCategoryDto
  ): Promise<BaseResponse<InsurerKeyValueCategory>> {
    const createdCategory = await this.keyValueCat.createInsKeyvalue(dto);
    return ResponseFactory.created(createdCategory, "Category created successfully");
  }

  @Get(':id')
  @ApiOperation({ summary: "Get Insurer Key Value Category by ID" })
  @ApiResponse({
    status: 200,
    description: "Category retrieved successfully",
    type: BaseResponse<InsurerKeyValueCategory>,
  })
  async getCategoryById(
    @Param("id") id: string
  ): Promise<BaseResponse<InsurerKeyValueCategory>> {
    const category = await this.keyValueCat.findByIdInskeyValue(id);
    return ResponseFactory.success(category, "Category retrieved successfully");
  }

  @Put(':id')
  @ApiOperation({ summary: "Update Insurer Key Value Category by ID" })
  @ApiResponse({
    status: 200,
    description: "Category updated successfully",
    type: BaseResponse<UpdateInsurerKeyValueCategoryDto>,
  })
  async updateCategory(
    @Param("id") id: string,
    @Body() dto: UpdateInsurerKeyValueCategoryDto
  ): Promise<BaseResponse<InsurerKeyValueCategory>> {
    const updatedCategory = await this.keyValueCat.updateInsKeyValue({ ...dto, id });
    return ResponseFactory.success(updatedCategory, "Category updated successfully");
  }

  @Get()
  @ApiOperation({
    summary: "List all Insurer Key Value Categories with pagination",
  })
  @ApiResponse({
    status: 200,
    description: "Categories retrieved successfully",
    type: BaseResponse,
  })
  async listCategories(
    @Query() query: InsurerKeyValueCatListDto
  ): Promise<BaseResponse<any>> {
    const { page = 1, limit = 10, ...filters } = query;
    const { items, total, currentPage, totalPages } =
      await this.keyValueCat.listInsurerKeyValue({ page, limit, ...filters });

    return ResponseFactory.success(
      { items, total, page: currentPage, limit, totalPages },
      "Categories retrieved successfully"
    );
  }

  @Post('delete')
  @ApiOperation({ summary: "Delete one or more Insurer Key Value Categories" })
  @ApiResponse({
    status: 200,
    description: "Category(ies) deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteCategory(
    @Body() body: DeleteInskeyValueCateg
  ): Promise<BaseResponse<null>> {
    await this.keyValueCat.deleteInsKeyValue(body.ids);
    return ResponseFactory.success(null, "Category(ids) deleted successfully");
  }
}