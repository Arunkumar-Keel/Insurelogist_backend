import { Body, Controller, Get, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { KeyValueCategoryService } from './key-value-category.service';
import { BaseResponse, ResponseFactory } from '@app/shared';
import type { Request as ExpressRequest } from 'express';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { CreateKeyValueCategoryDto, ListKeyValueCategoryFilterDto, UpdateKeyValueCategoryDto } from './dto/key-value-category.dto';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../../auth/guards/jwt-auth.guard';

@Controller('insurelogist')
@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class KeyValueCategoryController {
  constructor(private readonly keyValueCategoryService: KeyValueCategoryService) {}

  @Post("crm/key-value-category")
    @ApiOperation({ summary: "Create a new  Key Value Category" })
    @ApiResponse({
      status: 201,
      description: "Key Value Category created successfully",
      type: BaseResponse<CreateKeyValueCategoryDto>,
    })
    async createKeyValueCategory(
      @Body() dto: CreateKeyValueCategoryDto,
      @Req() req: ExpressRequest,
      
    ): Promise<BaseResponse<CreateKeyValueCategoryDto>> {
      const meta = extractMeta(req);
      const category = await this.keyValueCategoryService.createKeyValueCategory(dto,meta);
      return ResponseFactory.created(category, "Key Value Category Created Successfully");
    }
  
  
    @Get("crm/key-value-category/:id")
    @ApiOperation({ summary: "Get a  Key Value Category by ID" })
    @ApiResponse({
      status: 200,
      description: "Key Value Category retrieved successfully",
      type: BaseResponse<CreateKeyValueCategoryDto>,
    })
    async getKeyValueCategory(
      @Param("id") id: string,
       @Req() req: ExpressRequest
  
    ): Promise<BaseResponse<CreateKeyValueCategoryDto>> {
      const meta = extractMeta(req);
      const category = await this.keyValueCategoryService.getKeyValueCategory(id,meta);
      return ResponseFactory.success(category, "Key Value Category  retrieved successfully");
    }
  
    @Get("crm/key-value-category")
    @ApiOperation({ summary: "List  key Values Category with filters, pagination and sort" })
    @ApiResponse({
      status: 200,
      description: " key Values Category retrieved successfully",
      type: BaseResponse<{ items: CreateKeyValueCategoryDto[]; total: number }>,
    })
    async listKeyValueCategory(
      @Query() query: ListKeyValueCategoryFilterDto
    ): Promise<BaseResponse<any>> {
      const {
        page,
        limit,
        sortBy,
        sortOrder,
        dropdown = false,
         ...filters

      } = query;
  
      const result = await this.keyValueCategoryService.listKeyValueCategory({
        page: Number(page),
        limit: Number(limit),
         filters,
        sortBy,
        sortOrder,
        dropdown,
      });
  
      const { items = [], total = 0, currentPage = page, limit: responseLimit = limit, totalPages = 0 } = result;
      return ResponseFactory.success(
        { items, total, page: currentPage, limit: responseLimit, totalPages },
  
        "key Values Category retrieved successfully"
      );
    }
  
  
  
  
    @Put("crm/key-value-category/:id")
    @ApiOperation({ summary: "Update a   Key Value Category  by ID" })
    @ApiResponse({
      status: 200,
      description: "Key Value Category updated successfully",
      type: BaseResponse<UpdateKeyValueCategoryDto>,
    })
    async updateKeyValueCategory(
      @Param("id") id: string,
      @Body() dto: UpdateKeyValueCategoryDto,
       @Req() req: ExpressRequest
  
    ): Promise<BaseResponse<UpdateKeyValueCategoryDto>> {
      const meta = extractMeta(req);
      const updatedKeyValueCategory = await this.keyValueCategoryService.updateKeyValueCategory({
        ...dto,
        id: id,
      },meta);
  
      return ResponseFactory.success<UpdateKeyValueCategoryDto>(
        updatedKeyValueCategory,
        "Key Value Category updated successfully"
      );
    }
  
    @Post("crm/key-value-category-delete")
    @ApiOperation({ summary: "Delete a  Key Value Category by ID" })
    @ApiResponse({
      status: 200,
      description: "Key Value Category deleted successfully",
      type: BaseResponse<null>,
    })
    async deleteKeyValueCategory(@Body() dto: DeleteDto,
     @Req() req: ExpressRequest
  
    ): Promise<BaseResponse<null>> {
      const meta = extractMeta(req);
      await this.keyValueCategoryService.deleteKeyValueCategory(dto,meta);
      return ResponseFactory.success(null, "Key Value deleted successfully");
    }
  
}
