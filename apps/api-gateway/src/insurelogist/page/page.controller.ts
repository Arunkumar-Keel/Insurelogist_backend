import { Body, Controller, Get, Param, Post, Put, Query, Req } from '@nestjs/common';
import { PageService } from './page.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import type { Request as ExpressRequest } from 'express';
import { CreatePageDto, ListPageFilterDto, UpdatePageDto } from './dto/page.dto';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

@Controller('page')
export class PageController {
  constructor(private readonly pageService: PageService) { }

  @Post("page")
  @ApiOperation({ summary: "Create a new page" })
  @ApiResponse({
    status: 201,
    description: "Page created successfully",
    type: BaseResponse<CreatePageDto>,
  })
  async createPage(
    @Body() dto: CreatePageDto,
    @Req() req: ExpressRequest,

  ): Promise<BaseResponse<CreatePageDto>> {
    const meta = extractMeta(req);
    const category = await this.pageService.createPage(dto, meta);
    return ResponseFactory.created(category, "Page Created Successfully");
  }

  @Get("page/:id")
  @ApiOperation({ summary: "Get a Page by ID" })
  @ApiResponse({
    status: 200,
    description: "Page retrieved successfully",
    type: BaseResponse<CreatePageDto>,
  })
  async getPage(
    @Param("id") id: string,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<CreatePageDto>> {
    const meta = extractMeta(req);
    const category = await this.pageService.getPage(id, meta);
    return ResponseFactory.success(category, "Page  retrieved successfully");
  }

  @Get("page")
  @ApiOperation({ summary: "List Page with filters, pagination and sort" })
  @ApiResponse({
    status: 200,
    description: "Page retrieved successfully",
    type: BaseResponse<{ items: CreatePageDto[]; total: number }>,
  })
  async listPage(
    @Query() query: ListPageFilterDto
  ): Promise<BaseResponse<any>> {
    const {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters

    } = query;

    const result = await this.pageService.listPage({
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

      "Page retrieved successfully"
    );
  }


  @Put("page/:id")
  @ApiOperation({ summary: "Update a Page by ID" })
  @ApiResponse({
    status: 200,
    description: "Page updated successfully",
    type: BaseResponse<UpdatePageDto>,
  })
  async updatePageCategory(
    @Param("id") id: string,
    @Body() dto: UpdatePageDto,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<UpdatePageDto>> {
    const meta = extractMeta(req);
    const updatedPage = await this.pageService.updatePage({
      ...dto,
      id: id,
    }, meta);

    return ResponseFactory.success<UpdatePageDto>(
      updatedPage,
      "Page updated successfully"
    );
  }

  @Post("page-delete")
  @ApiOperation({ summary: "Delete a  Page by ID" })
  @ApiResponse({
    status: 200,
    description: "Page deleted successfully",
    type: BaseResponse<null>,
  })
  async deletePage(@Body() dto: DeleteDto,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.pageService.deletePage(dto, meta);
    return ResponseFactory.success(null, "Page deleted successfully");
  }
}
