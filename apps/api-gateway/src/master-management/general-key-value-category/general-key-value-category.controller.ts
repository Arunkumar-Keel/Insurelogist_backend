import { Controller, Get, Post, Body, Param, Delete, Put, Query } from '@nestjs/common';
import { GeneralKeyValueCategoryService } from './general-key-value-category.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { ListGeneralKeyValueCategoryFilterDto ,CreateGeneralKeyValueCategoryDto,UpdateGeneralKeyValueCategoryDto} from './dto/general-key-value-category.dto';

@Controller("reference")
export class GeneralKeyValueCategoryController {
  constructor(private readonly generalKeyValueCategoryService: GeneralKeyValueCategoryService) {}

 // Create General Key Value Category

  @Post("general/key-value-category")
  @ApiOperation({ summary: "Create a new General Key Value Category" })
  @ApiResponse({
    status: 201,
    description: "General Key Value Category created successfully",
    type: BaseResponse<CreateGeneralKeyValueCategoryDto>,
  })
  async createGeneralKeyValueCategory(
    @Body() dto: CreateGeneralKeyValueCategoryDto
  ): Promise<BaseResponse<CreateGeneralKeyValueCategoryDto>> {
    const category = await this.generalKeyValueCategoryService.createGeneralKeyValueCategory(dto);
    return ResponseFactory.created(category, "General Key Value Category Created Successfully");
  }

  // General Key Value Category ListAll

  @Get("general/key-value-category")
  @ApiOperation({ summary: "List all General key Value Category" })
  @ApiResponse({
    status: 200,
    description: "General key Value Category retrieved successfully",
    type: BaseResponse<CreateGeneralKeyValueCategoryDto[]>,
  })
  async listGeneralKeyValueCategoryAll(): Promise<BaseResponse<CreateGeneralKeyValueCategoryDto[]>> {
    const categoryvalue = await this.generalKeyValueCategoryService.listGeneralKeyValueCategoryAll();

    return ResponseFactory.success(categoryvalue, "General key Value Category retrieved successfully");
  }

  @Get("general/key-value-category/:id")
  @ApiOperation({ summary: "Get a  Key Value Category by ID" })
  @ApiResponse({
    status: 200,
    description: "General Key Value Category retrieved successfully",
    type: BaseResponse<CreateGeneralKeyValueCategoryDto>,
  })
  async getGeneralKeyValueCategory(
    @Param("id") id: string
  ): Promise<BaseResponse<CreateGeneralKeyValueCategoryDto>> {
    const category = await this.generalKeyValueCategoryService.getGeneralKeyValueCategory(id);
    return ResponseFactory.success(category, "General Key Value Category  retrieved successfully");
  }

  @Get("general/general-key-value-category")
  @ApiOperation({ summary: "List General  key Values Category with filters, pagination and sort" })
  @ApiResponse({
    status: 200,
    description: "General  key Values Category retrieved successfully",
    type: BaseResponse<{ items: CreateGeneralKeyValueCategoryDto[]; total: number }>,
  })
  async listGeneralKeyValueCategory(
    @Query() query: ListGeneralKeyValueCategoryFilterDto): Promise<BaseResponse<any>> {
    const { page = 1, limit = 10 } = query;
        const { items, total, currentPage, totalPages } = await this.generalKeyValueCategoryService.listGeneralKeyValueCategory({ page, limit });
    
        return ResponseFactory.success(
          { items, total, page: currentPage, limit, totalPages },
          "General key Values Category retrieved successfully"
        );
   
  }

  @Put("general/general-key-value-category/:id")
  @ApiOperation({ summary: "Update a General  Key Value Category  by ID" })
  @ApiResponse({
    status: 200,
    description: "General Key Value Category updated successfully",
    type: BaseResponse<UpdateGeneralKeyValueCategoryDto>,
  })
  async updateGeneralKeyValueCategory(
    @Param("id") id: string,
    @Body() dto: UpdateGeneralKeyValueCategoryDto
  ): Promise<BaseResponse<UpdateGeneralKeyValueCategoryDto>> {
    const updatedGeneralKeyValueCategory = await this.generalKeyValueCategoryService.updateGeneralKeyValueCategory({
      ...dto,
      id: id,
    });

    return ResponseFactory.success<UpdateGeneralKeyValueCategoryDto>(
      updatedGeneralKeyValueCategory,
      "General Key Value Category updated successfully"
    );
  }

  @Delete("general/key-value-category/:id")
  @ApiOperation({ summary: "Delete a General Key Value Category by ID" })
  @ApiResponse({
    status: 200,
    description: "General  Key Value Category deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteGeneralKeyValueCategory(@Param("id") id: string): Promise<BaseResponse<null>> {
    await this.generalKeyValueCategoryService.deleteGeneralKeyValueCategory(id);

    return ResponseFactory.success(null, "General Key Value deleted successfully");
  }



}
