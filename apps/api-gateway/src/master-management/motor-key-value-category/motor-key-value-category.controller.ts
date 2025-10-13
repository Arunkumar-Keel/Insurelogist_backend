import { Controller, Get, Post, Body, Param, Put, Query } from '@nestjs/common';
import { MotorKeyValueCategoryService } from './motor-key-value-category.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateKeyValueCategoryDto, DeleteMotorKeyValueCategoryDto, ListCategoryFilterDto, UpdateKeyValueCategoryDto } from './dto/motor-key-value-category.dto';

@Controller("reference")
export class MotorKeyValueCategoryController {
  constructor(private readonly motorKeyValueCategoryService: MotorKeyValueCategoryService) {}

 // Create KeyValueCategory
 
   @Post("motor/key-value-category")
   @ApiOperation({ summary: "Create a new category" })
  @ApiResponse({
     status: 201,
     description: "category created successfully",
     type: BaseResponse<CreateKeyValueCategoryDto>,
   })
   async createCategory(
     @Body() dto: CreateKeyValueCategoryDto
   ): Promise<BaseResponse<CreateKeyValueCategoryDto>> {
     const category = await this.motorKeyValueCategoryService.createCategory(dto);
     return ResponseFactory.created(category, "category created successfully");
   }
 
  
 
   @Get("motor/key-value-category/:id")
   @ApiOperation({ summary: "Get a Category Key Value  by ID" })
   @ApiResponse({
     status: 200,
     description: "Category Key Value retrieved successfully",
     type: BaseResponse<CreateKeyValueCategoryDto>,
   })
   async getCategoryKeyValue(
     @Param("id") id: string
   ): Promise<BaseResponse<CreateKeyValueCategoryDto>> {
     const category = await this.motorKeyValueCategoryService.getCategoryKeyValue(id);
     return ResponseFactory.success(category, "Category Key Value retrieved successfully");
   }
 
   @Get("motor/key-value-category")
   @ApiOperation({ summary: "List Category key Values with filters, pagination and sort" })
   @ApiResponse({
     status: 200,
     description: "Category key Values retrieved successfully",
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
  const {
    page,
    limit,
    sortBy,
    sortOrder,
    dropdown = false,
    ...filters
  } = query;

  const result = await this.motorKeyValueCategoryService.listCategoryValue({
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
    { 
      items, 
      total, 
      page: currentPage, 
      limit: responseLimit, 
      totalPages 
    },
    "Category key Values retrieved successfully"
  );
}
 
   @Put("motor/key-value-category/:id")
   @ApiOperation({ summary: "Update a Category Key Value by ID" })
   @ApiResponse({
     status: 200,
     description: "Category Key Value updated successfully",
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
       "Category Key Value updated successfully"
     );
   }
 
   @Post("motor/key-value-category-delete")
   @ApiOperation({ summary: "Delete a Category Key Value by ID" })
   @ApiResponse({
     status: 200,
     description: "Category Key Value deleted successfully",
     type: BaseResponse<null>,
   })
   async deleteCategoryKeyValue(@Body() dto: DeleteMotorKeyValueCategoryDto): Promise<BaseResponse<null>> {
     await this.motorKeyValueCategoryService.deleteCategoryValue(dto);
 
     return ResponseFactory.success(null, "Category Key Value deleted successfully");
   }
 
 
}
