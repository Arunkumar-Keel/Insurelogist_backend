import { BaseResponse, ResponseFactory } from '@app/shared';
import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseInterceptors, UploadedFile } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { InsuranceKeyValueCatService } from './insur-key-value-cat.service';
import { PaginationDto } from '../../master-management/dtos/pagination.dto';
import { CreateInsurerKeyValueCategoryDto, UpdateInsurerKeyValueCategoryDto } from '../dtos/insurer-key-value-category.dto';
import { InsurerKeyValueCategory } from '../interfaces/insurer-key-value-category.interface';


@ApiTags("Insurer Key Value Category")
@Controller("reference")
export class InsuranceKeyValueCatController {

  constructor(private readonly keyValueCat: InsuranceKeyValueCatService) { }

  @Post('/motor/insurer/key_value_categ')
  @ApiOperation({ summary: "Create a new Insurer Key Value Category" })
  @ApiResponse({
    status: 201,
    description: "Category created successfully",
    type: BaseResponse<CreateInsurerKeyValueCategoryDto>,
  })
  async createInsCategory(
    @Body() dto: CreateInsurerKeyValueCategoryDto
  ): Promise<BaseResponse<InsurerKeyValueCategory>> {
    const createdCategory =
      await this.keyValueCat.createInsKeyvalue(dto);
    return ResponseFactory.created(createdCategory, "Category created successfully");
  }

  @Get("/motor/insurer/key_value_categ/:id")
  @ApiOperation({ summary: "Get Insurer Key Value Category by ID" })
  @ApiResponse({
    status: 200,
    description: "Category retrieved successfully",
    type: BaseResponse<CreateInsurerKeyValueCategoryDto>,
  })
  async getCategoryById(
    @Param("iplIdFormat") iplIdFormat: string
  ): Promise<BaseResponse<InsurerKeyValueCategory>> {
    const category =
      await this.keyValueCat.findByIdInskeyValue(iplIdFormat);
    return ResponseFactory.success(category, "Category retrieved successfully");
  }

  @Put("/motor/insurer/key_value_categ/:id")
  @ApiOperation({ summary: "Update Insurer Key Value Category by ID" })
  @ApiResponse({
    status: 200,
    description: "Category updated successfully",
    type: BaseResponse<UpdateInsurerKeyValueCategoryDto>,
  })
  async updateCategory(
    @Param("iplIdFormat") iplIdFormat: string,
    @Body() dto: UpdateInsurerKeyValueCategoryDto
  ): Promise<BaseResponse<InsurerKeyValueCategory>> {
    const updatedCategory =
      await this.keyValueCat.updateInsKeyValue({ ...dto, iplIdFormat });
    return ResponseFactory.success(updatedCategory, "Category updated successfully");
  }

  @Get('/motor/insurer/key_value_categ/list')
  @ApiOperation({
    summary: "List all Insurer Key Value Categories with pagination",
  })
  @ApiResponse({
    status: 200,
    description: "Categories retrieved successfully",
    type: BaseResponse,
  })
  async listCategories(
    @Query() query: PaginationDto
  ): Promise<BaseResponse<any>> {
    const { page = 1, limit = 10 } = query;
    const { items, total, currentPage, totalPages } =
      await this.keyValueCat.listInsurerKeyValue({ page, limit });

    return ResponseFactory.success(
      { items, total, page: currentPage, limit, totalPages },
      "Categories retrieved successfully"
    );
  }

  @Delete("/motor/insurer/key_value_categ/:id")
  @ApiOperation({ summary: "Delete Insurer Key Value Category by ID" })
  @ApiResponse({
    status: 200,
    description: "Category deleted successfully",
    type: BaseResponse<null>,
  })

  async deleteCategory(@Param("iplIdFormat") iplIdFormat: string): Promise<BaseResponse<null>> {
    await this.keyValueCat.deleteInsKeyValue(iplIdFormat);
    return ResponseFactory.success(null, "Category deleted successfully");
  }

}


