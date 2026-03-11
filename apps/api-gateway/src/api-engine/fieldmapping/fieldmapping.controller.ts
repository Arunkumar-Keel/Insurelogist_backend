import { Controller, Get, Post, Body, Param, Put, Query, Req, UseGuards } from '@nestjs/common';
import { FieldmappingService } from './fieldmapping.service';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { FieldMapping } from './interface/fieldmapping.interface';
import { CreateFieldMappingDto, ListFieldMappingDto, UpdateFieldMappingDto } from './dto/fieldmapping.dto';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@Controller()
@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class FieldmappingController {
  constructor(private readonly fieldmappingService: FieldmappingService) { }

  @Post("api-engine/field-mapping")
  @ApiOperation({ summary: "Create a new field mapping" })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.FIELD_MAPPING.CREATED_SUCCESS,
    type: BaseResponse<FieldMapping>,
  })
  async createFieldMapping(
    @Body() dto: CreateFieldMappingDto,
     @Req() req: ExpressRequest,
  ): Promise<BaseResponse<FieldMapping>> {
      const meta = extractMeta(req);

    const field = await this.fieldmappingService.createFieldMapping(dto,meta);
    const parsedResponse = {
      ...field,
      mappingConfig:
        typeof field.mappingConfig === "string" ? JSON.parse(field.mappingConfig) : field.mappingConfig,

    };
    return ResponseFactory.created(parsedResponse, ResponseMessages.FIELD_MAPPING.CREATED_SUCCESS);
  }


  @Get("api-engine/field-mapping/:id")
  @ApiOperation({ summary: "Get a field mapping by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.FIELD_MAPPING.FETCH_SUCCESS,
    type: BaseResponse<FieldMapping>,
  })
  async getFieldMapping(
    @Param("id") id: string,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<FieldMapping>> {
    const meta = extractMeta(req);
    const keyValue = await this.fieldmappingService.getFieldMapping(id,meta) as any;
    return ResponseFactory.success({
      ...keyValue,
      mappingConfig: keyValue.mappingConfig ? JSON.parse(keyValue.mappingConfig) : {},
    }, ResponseMessages.FIELD_MAPPING.FETCH_SUCCESS);
  }
  @Put("api-engine/field-mapping/:id")
  @ApiOperation({ summary: "Update a field mapping by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.FIELD_MAPPING.UPDATED_SUCCESS,
    type: BaseResponse<FieldMapping>,
  })
  async updateFieldMapping(
    @Param("id") id: string,
    @Body() dto: UpdateFieldMappingDto,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<FieldMapping>> {
        const meta = extractMeta(req);
   
    const parsedDto = {
      ...dto,
      mappingConfig: typeof dto.mappingConfig === "string"
          ? JSON.parse(dto.mappingConfig)
          : dto.mappingConfig,
    };
        const field = await this.fieldmappingService.updateFieldMapping({ ...parsedDto, id },meta);
 const parsedResponse = {
      ...field,
      mappingConfig:
        typeof field.mappingConfig === "string" ? JSON.parse(field.mappingConfig) : field.mappingConfig,
      
    };
    return ResponseFactory.success(parsedResponse, ResponseMessages.FIELD_MAPPING.UPDATED_SUCCESS);
  }

  @Post("api-engine/field-mapping-delete")
  @ApiOperation({ summary: "Delete a field mapping by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.FIELD_MAPPING.DELETED_SUCCESS,
    type: BaseResponse<null>,
  })
  async deleteFieldMapping(@Body() dto: DeleteDto,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.fieldmappingService.deleteFieldMapping(dto,meta);

    return ResponseFactory.success(null, ResponseMessages.FIELD_MAPPING.DELETED_SUCCESS);
  }

  @Get("api-engine/field-mapping")
  @ApiOperation({ summary: "List field-mapping with filters, pagination and sort" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.FIELD_MAPPING.FETCH_SUCCESS,
    type: BaseResponse<{ items: FieldMapping[]; total: number }>,
  })
  async listFieldMapping(
    @Query() query: ListFieldMappingDto
  ): Promise<BaseResponse<any>> {
    const {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;

    const result = await this.fieldmappingService.listFieldMapping({
      page: Number(page),
      limit: Number(limit),
      filters,
      sortBy,
      sortOrder,
      dropdown,
    });
 const parsedItems = result.items.map((item: any) => ({
      ...item,
      mappingConfig:
        typeof item.mappingConfig === 'string'
          ? JSON.parse(item.mappingConfig)
          : item.mappingConfig,
     
    }));
    const { items = [], total = 0, currentPage = page, limit: responseLimit = limit, totalPages = 0 } = result;
    return ResponseFactory.success(
      { items:parsedItems, total, page: currentPage, limit: responseLimit, totalPages },

      ResponseMessages.FIELD_MAPPING.FETCH_SUCCESS
    );
  }

}
