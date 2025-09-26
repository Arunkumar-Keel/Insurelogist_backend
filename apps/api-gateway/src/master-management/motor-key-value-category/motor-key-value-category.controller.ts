import { Controller, Get, Post, Body, Param, Delete, Put } from '@nestjs/common';
import { MotorKeyValueCategoryService } from './motor-key-value-category.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateKeyValueCategoryDto, ListCategoryFilterDto, UpdateKeyValueCategoryDto } from './dto/motor-key-value-category.dto';

@Controller('motor-key-value-category')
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
 
   // KeyValueCategory ListAll
 
   @Get("motor/category-value-list-all")
   @ApiOperation({ summary: "List all Category key Value" })
 
   @ApiResponse({
     status: 200,
     description: "Category key Value retrieved successfully",
     type: BaseResponse<CreateKeyValueCategoryDto[]>,
   })
   async listCategoryKeyValue(): Promise<BaseResponse<CreateKeyValueCategoryDto[]>> {
     const categoryvalue = await this.motorKeyValueCategoryService.listCategorykeyValue();
 
     return ResponseFactory.success(categoryvalue, "Category key Value  retrieved successfully");
   }
 
   @Get("motor/category-key-value/:id")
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
 
   @Post("motor/category-value-list")
   @ApiOperation({ summary: "List Category key Values with filters, pagination and sort" })
   @ApiResponse({
     status: 200,
     description: "Category key Values retrieved successfully",
     type: BaseResponse<{ items: CreateKeyValueCategoryDto[]; total: number }>,
   })
   async listCategoryValue(
     @Body() dto: ListCategoryFilterDto,
   ): Promise<BaseResponse<{ items: CreateKeyValueCategoryDto[]; total: number }>> {
 
     const categoryvalue = await this.motorKeyValueCategoryService.listCategoryValue(dto);
 
     return ResponseFactory.success(
       categoryvalue,
       "Category key Values retrieved successfully"
     );
   }
 
   @Put("motor/category-key-value/:id")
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
 
   @Delete("motor/delete-category-key-value/:id")
   @ApiOperation({ summary: "Delete a Category Key Value by ID" })
   @ApiResponse({
     status: 200,
     description: "Category Key Value deleted successfully",
     type: BaseResponse<null>,
   })
   async deleteCategoryKeyValue(@Param("id") id: string): Promise<BaseResponse<null>> {
     await this.motorKeyValueCategoryService.deleteCategoryValue(id);
 
     return ResponseFactory.success(null, "Category Key Value deleted successfully");
   }
 
 
}
