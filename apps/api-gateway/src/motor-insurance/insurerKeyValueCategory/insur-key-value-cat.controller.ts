import { BaseResponse, ResponseFactory } from '@app/shared';
import { Controller, Get, Post, Put, Body, Query, Param, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { InsuranceKeyValueCatService } from './insur-key-value-cat.service';
import { CreateInsurerKeyValueCategoryDto, DeleteInskeyValueCateg, InsurerKeyValueCatListDto, UpdateInsurerKeyValueCategoryDto } from '../dtos/insurer-key-value-category.dto';
import { InsurerKeyValueCategory } from '../interfaces/insurer-key-value-category.interface';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@ApiTags("Insurer-Key-Value-Category")
@Controller("reference/insurer/key-value-category")
 @ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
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
    @Body() dto: CreateInsurerKeyValueCategoryDto,
    @Req() req: ExpressRequest,
    
  ): Promise<BaseResponse<InsurerKeyValueCategory>> {
    const meta = extractMeta(req);
    const createdCategory = await this.keyValueCat.createInsKeyvalue(dto,meta);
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
    @Param("id") id: string,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<InsurerKeyValueCategory>> {
    const meta = extractMeta(req);
    const category = await this.keyValueCat.findByIdInskeyValue(id,meta);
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
     @Req() req: ExpressRequest,
    @Body() dto: UpdateInsurerKeyValueCategoryDto
  ): Promise<BaseResponse<InsurerKeyValueCategory>> {
        const meta = extractMeta(req);
    const updatedCategory = await this.keyValueCat.updateInsKeyValue({ ...dto, id },meta);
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
    @Body() body: DeleteInskeyValueCateg,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<null>> {
     const meta = extractMeta(req);
    await this.keyValueCat.deleteInsKeyValue(body.ids,meta);
    return ResponseFactory.success(null, "Category(ids) deleted successfully");
  }
}