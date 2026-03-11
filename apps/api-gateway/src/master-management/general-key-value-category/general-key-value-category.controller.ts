import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Put,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import { GeneralKeyValueCategoryService } from "./general-key-value-category.service";
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse } from "@nestjs/swagger";
import { BaseResponse, ResponseFactory } from "@app/shared";
import {
  ListGeneralKeyValueCategoryFilterDto,
  CreateGeneralKeyValueCategoryDto,
  UpdateGeneralKeyValueCategoryDto,
} from "./dto/general-key-value-category.dto";
import { DeleteDto } from "@app/shared/dtos/pagination.dto";
import type { Request as ExpressRequest } from "express";
import { extractMeta } from "@app/shared/utils/request-meta.util";
import { JwtTokenGuard } from "../../auth/guards/jwt-auth.guard";

@Controller("reference")

export class GeneralKeyValueCategoryController {
  constructor(
    private readonly generalKeyValueCategoryService: GeneralKeyValueCategoryService
  ) { }

  // Create General Key Value Category
  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post("general/key-value-category")
  @ApiOperation({ summary: "Create a new General Key Value Category" })
  @ApiResponse({
    status: 201,
    description: "General Key Value Category created successfully",
    type: BaseResponse<CreateGeneralKeyValueCategoryDto>,
  })
  async createGeneralKeyValueCategory(
    @Body() dto: CreateGeneralKeyValueCategoryDto,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<CreateGeneralKeyValueCategoryDto>> {
    const meta = extractMeta(req);
    const category =
      await this.generalKeyValueCategoryService.createGeneralKeyValueCategory(
        dto,
        meta
      );
    return ResponseFactory.created(
      category,
      "General Key Value Category Created Successfully"
    );
  }

 
  @Get("general/key-value-category/:id")
  @ApiOperation({ summary: "Get a  Key Value Category by ID" })
  @ApiResponse({
    status: 200,
    description: "General Key Value Category retrieved successfully",
    type: BaseResponse<CreateGeneralKeyValueCategoryDto>,
  })
  async getGeneralKeyValueCategory(
    @Param("id") id: string,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<CreateGeneralKeyValueCategoryDto>> {
    const meta = extractMeta(req);
    const category =
      await this.generalKeyValueCategoryService.getGeneralKeyValueCategory(
        id,
        meta
      );
    return ResponseFactory.success(
      category,
      "General Key Value Category  retrieved successfully"
    );
  }


  @Get("general/key-value-category")
  @ApiOperation({
    summary:
      "List General key Values Category with filters, pagination and sort",
  })
  @ApiResponse({
    status: 200,
    description: "General key Values Category retrieved successfully",
    type: BaseResponse<{
      items: CreateGeneralKeyValueCategoryDto[];
      total: number;
    }>,
  })
  async listGeneralKeyValueCategory(
    @Query() query: ListGeneralKeyValueCategoryFilterDto
  ): Promise<BaseResponse<any>> {
    const {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;

    const result =
      await this.generalKeyValueCategoryService.listGeneralKeyValueCategory({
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
      totalPages = 0,
    } = result;
    return ResponseFactory.success(
      { items, total, page: currentPage, limit: responseLimit, totalPages },

      "General key Values Category retrieved successfully"
    );
  }

  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Put("general/key-value-category/:id")
  @ApiOperation({ summary: "Update a General  Key Value Category  by ID" })
  @ApiResponse({
    status: 200,
    description: "General Key Value Category updated successfully",
    type: BaseResponse<UpdateGeneralKeyValueCategoryDto>,
  })
  async updateGeneralKeyValueCategory(
    @Param("id") id: string,
    @Body() dto: UpdateGeneralKeyValueCategoryDto,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<UpdateGeneralKeyValueCategoryDto>> {
    const meta = extractMeta(req);
    const updatedGeneralKeyValueCategory =
      await this.generalKeyValueCategoryService.updateGeneralKeyValueCategory(
        {
          ...dto,
          id: id,
        },
        meta
      );

    return ResponseFactory.success<UpdateGeneralKeyValueCategoryDto>(
      updatedGeneralKeyValueCategory,
      "General Key Value Category updated successfully"
    );
  }

  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post("general/key-value-category-delete")
  @ApiOperation({ summary: "Delete a General Key Value Category by ID" })
  @ApiResponse({
    status: 200,
    description: "General  Key Value Category deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteGeneralKeyValueCategory(
    @Body() dto: DeleteDto,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.generalKeyValueCategoryService.deleteGeneralKeyValueCategory(
      dto,
      meta
    );
    return ResponseFactory.success(
      null,
      "General Key Value deleted successfully"
    );
  }

  @Get("general/key-value-store/tree/:code")
  @ApiOperation({ summary: "List data in tree structure by category code" })
  @ApiQuery({
    name: "maxDepth",
    type: Number,
    required: false,
    description: "Maximum hierarchy depth (default: 999)",
    example: 2,
  })
  async getGeneralKeyValueCategoryProduct(
    @Param("code") code: string,
    @Req() req: ExpressRequest,
    @Query("maxDepth") maxDepthParam?: number
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);

    const maxDepth = maxDepthParam ? Number(maxDepthParam) : 999;

    const result =
      await this.generalKeyValueCategoryService.getGeneralKeyValueCategoryProduct(
        code,
        meta,
        maxDepth
      );

    return ResponseFactory.success(
      result,
      "General Key Value Category  retrieved successfully"
    );
  }
}
