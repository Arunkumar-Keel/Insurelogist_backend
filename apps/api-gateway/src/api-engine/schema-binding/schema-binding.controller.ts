import { Controller, Get, Post, Body, Param, Query, Put, Req, UseGuards } from '@nestjs/common';
import { SchemaBindingService } from './schema-binding.service';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { SchemaBinding } from './interface/schema-binding.interface';
import { CreateSchemaBindingDto, ListSchemaBindingDto, UpdateSchemaBindingDto } from './dto/schema-binding.dto';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@Controller()
@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)

export class SchemaBindingController {
  constructor(private readonly schemaBindingService: SchemaBindingService) {}

   @Post("api-engine/schema-binding")
    @ApiOperation({ summary: "Create a new schema binding" })
    @ApiResponse({
      status: 201,
      description: ResponseMessages.SCHEMA.CREATE_SUCCESS,
      type: BaseResponse<SchemaBinding>,
    })
    async createSchemaBinding(
      @Body() dto: CreateSchemaBindingDto,
      @Req() req: ExpressRequest,
    ): Promise<BaseResponse<SchemaBinding>> {
       const meta = extractMeta(req);
      const field = await this.schemaBindingService.createSchemaBinding(dto,meta);
     
      return ResponseFactory.created(field, ResponseMessages.SCHEMA_BINDING.CREATE_SUCCESS);
    }
  
  
    @Get("api-engine/schema-binding/:id")
    @ApiOperation({ summary: "Get a Schema binding by ID" })
    @ApiResponse({
      status: 200,
      description: ResponseMessages.SCHEMA_BINDING.FETCH_SUCCESS,
      type: BaseResponse<SchemaBinding>,
    })
    async getSchemaBinding(
      @Param("id") id: string,
      @Req() req: ExpressRequest

    ): Promise<BaseResponse<SchemaBinding>> {
      const meta = extractMeta(req);
      const keyValue = await this.schemaBindingService.getSchemaBinding(id,meta);
      return ResponseFactory.success({
        ...keyValue,
      }, ResponseMessages.SCHEMA_BINDING.FETCH_SUCCESS);
    }
    @Put("api-engine/schema-binding/:id")
    @ApiOperation({ summary: "Update a schema binding by ID" })
    @ApiResponse({
      status: 200,
      description: ResponseMessages.SCHEMA_BINDING.UPDATE_SUCCESS,
      type: BaseResponse<SchemaBinding>,
    })
    async updateSchemaBinding(
      @Param("id") id: string,
      @Body() dto: UpdateSchemaBindingDto,
      @Req() req: ExpressRequest
    ): Promise<BaseResponse<SchemaBinding>> {
     const meta = extractMeta(req);
      const field = await this.schemaBindingService.updateSchemaBinding({ ...dto, id },meta);
      return ResponseFactory.success(field, ResponseMessages.SCHEMA_BINDING.UPDATE_SUCCESS);
    }
  
    @Post("api-engine/schema-binding-delete")
    @ApiOperation({ summary: "Delete a Schema binding by ID" })
    @ApiResponse({
      status: 200,
      description: ResponseMessages.SCHEMA_BINDING.DELETE_SUCCESS,
      type: BaseResponse<null>,
    })
    async deleteSchemaBinding(@Body() dto: DeleteDto,@Req() req: ExpressRequest
    ): Promise<BaseResponse<null>> {
      const meta = extractMeta(req);
      await this.schemaBindingService.deleteSchemaBinding(dto,meta);
  
      return ResponseFactory.success(null, ResponseMessages.SCHEMA_BINDING.DELETE_SUCCESS);
    }
  
    @Get("api-engine/schema-binding")
    @ApiOperation({ summary: "List schema binding with filters, pagination and sort" })
    @ApiResponse({
      status: 200,
      description: ResponseMessages.SCHEMA_BINDING.FETCH_SUCCESS,
      type: BaseResponse<{ items: SchemaBinding[]; total: number }>,
    })
    async listSchemaBinding(@Query() query: ListSchemaBindingDto) {
    const {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;

    const result = await this.schemaBindingService.listSchemaBinding({
      page: Number(page),
      limit: Number(limit),
      filters,
      sortBy,
      sortOrder,
      dropdown,
    });

    return ResponseFactory.success(
      {
        items: result.items,           
        total: result.total,
        page: result.currentPage,
        limit: result.limit,
        totalPages: result.totalPages,
      },
      ResponseMessages.SCHEMA_BINDING.FETCH_SUCCESS,
    );
  }
  
  
}
