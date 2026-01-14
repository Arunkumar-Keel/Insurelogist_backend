import { Controller, Get, Post, Body, Param, Query, Put, Req, UseGuards } from '@nestjs/common';
import { SchemaDependencyService } from './schema-dependency.service';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateSchemaDependencyDto, ListSchemaDependencyDto, UpdateSchemaDependencyDto } from './dto/schema-dependency.dto';
import { SchemaDependency } from './interface/schema-dependency.interface';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';


@Controller()
 @ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)

export class SchemaDependencyController {
  constructor(private readonly schemaDependencyService: SchemaDependencyService) { }

  @Post("api-engine/schema-dependency")
  @ApiOperation({ summary: "Create a new Schema Dependency" })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.SCHEMA_DEPENDENCY.CREATE_SUCCESS,
    type: BaseResponse<CreateSchemaDependencyDto>,
  })
  async createSchemaDependency(
    @Body() dto: CreateSchemaDependencyDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<CreateSchemaDependencyDto>> {
    const meta = extractMeta(req);
    const category = await this.schemaDependencyService.createSchemaDependency(dto,meta);
    return ResponseFactory.created(category, ResponseMessages.SCHEMA_DEPENDENCY.CREATE_SUCCESS);
  }

  @Get("api-engine/schema-dependency/:id")
  @ApiOperation({ summary: "Get a Schema Dependency by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.SCHEMA_DEPENDENCY.CREATE_SUCCESS,
    type: BaseResponse<SchemaDependency>,
  })
  async getSchemaDependency(
    @Param("id") id: string,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<SchemaDependency>> {
    const meta = extractMeta(req);
    const category = await this.schemaDependencyService.getSchemaDependency(id,meta);
    return ResponseFactory.success(category, ResponseMessages.SCHEMA_DEPENDENCY.FETCH_SUCCESS);
  }

  @Get("api-engine/schema-dependency")
  @ApiOperation({ summary: "List Schema Dependency with filters, pagination and sort" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.SCHEMA_DEPENDENCY.FETCH_SUCCESS,
    type: BaseResponse<{ items: SchemaDependency[]; total: number }>,
  })
  async listSchemaDependency(
    @Query() query: ListSchemaDependencyDto
  ): Promise<BaseResponse<any>> {
    const {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;

    const result = await this.schemaDependencyService.listSchemaDependency({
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

      ResponseMessages.SCHEMA_DEPENDENCY.FETCH_SUCCESS
    );
  }




  @Put("api-engine/schema-dependency/:id")
  @ApiOperation({ summary: "Update a Schema Dependency  by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.SCHEMA_DEPENDENCY.UPDATE_SUCCESS,
    type: BaseResponse<UpdateSchemaDependencyDto>,
  })
  async updateSchemaDependency(
    @Param("id") id: string,
    @Body() dto: UpdateSchemaDependencyDto,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<UpdateSchemaDependencyDto>> {
     const meta = extractMeta(req);
    const updatedSchemaDependency = await this.schemaDependencyService.updateSchemaDependency({
      ...dto,
      id: id,
    },meta);

    return ResponseFactory.success<UpdateSchemaDependencyDto>(
      updatedSchemaDependency,
      ResponseMessages.SCHEMA_DEPENDENCY.UPDATE_SUCCESS
    );
  }

  @Post("api-engine/schema-dependency-delete")
  @ApiOperation({ summary: "Delete a Schema Dependency by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.SCHEMA_DEPENDENCY.DELETE_SUCCESS,
    type: BaseResponse<null>,
  })
  async deleteSchemaDependency(@Body() dto: DeleteDto,@Req() req: ExpressRequest
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.schemaDependencyService.deleteSchemaDependency(dto,meta);

    return ResponseFactory.success(null, ResponseMessages.SCHEMA_DEPENDENCY.DELETE_SUCCESS);
  }
}
