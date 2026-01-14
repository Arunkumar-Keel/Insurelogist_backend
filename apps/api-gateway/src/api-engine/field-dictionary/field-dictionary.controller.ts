import { Controller, Get, Post, Body, Param, Put, Query, Req, UseGuards } from '@nestjs/common';
import { FieldDictionaryService } from './field-dictionary.service';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { FieldDictionaryDto, ListFieldDictionaryDto, UpdateFieldDictionaryDto } from './dto/field-dictionary.dto';
import { FieldDictionary } from './interface/field-dictionary.interface';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@Controller()
@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class FieldDictionaryController {
  constructor(private readonly fieldDictionaryService: FieldDictionaryService) { }
  @Post("api-engine/field-dictionary")
  @ApiOperation({ summary: "Create a new field dictionary" })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.FIELD_DICTIONARY.CREATE_SUCCESS,
    type: BaseResponse<FieldDictionary>,
  })
  async createFieldDictionary(
    @Body() dto: FieldDictionaryDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<FieldDictionary>> {
    const meta = extractMeta(req);
    const field = await this.fieldDictionaryService.createFieldDictionary(dto, meta);
    const parsedResponse = {
      ...field,
      constraints:
        typeof field.constraints === "string" ? JSON.parse(field.constraints) : field.constraints,
      widgetOptions:
        typeof field.widgetOptions === "string"
          ? JSON.parse(field.widgetOptions)
          : field.widgetOptions,
      dataSourceConfig:
        typeof field.dataSourceConfig === "string"
          ? JSON.parse(field.dataSourceConfig)
          : field.dataSourceConfig,
    };
    return ResponseFactory.created(parsedResponse, ResponseMessages.FIELD_DICTIONARY.CREATE_SUCCESS);
  }


  @Get("api-engine/field-dictionary/:id")
  @ApiOperation({ summary: "Get a field dictionary by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.FIELD_DICTIONARY.FETCH_SUCCESS,
    type: BaseResponse<FieldDictionary>,
  })
  async getFieldDictionary(
    @Param("id") id: string,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<FieldDictionary>> {
    const meta = extractMeta(req);
    const keyValue = await this.fieldDictionaryService.getFieldDictionary(id, meta) as any;
    return ResponseFactory.success({
      ...keyValue,
      constraints: keyValue.constraints ? JSON.parse(keyValue.constraints) : {},
      widgetOptions: keyValue.widgetOptions ? JSON.parse(keyValue.widgetOptions) : {},
      dataSourceConfig: keyValue.dataSourceConfig ? JSON.parse(keyValue.dataSourceConfig) : {},

    }, ResponseMessages.FIELD_DICTIONARY.FETCH_SUCCESS);
  }
  @Put("api-engine/field-dictionary/:id")
  @ApiOperation({ summary: "Update a field dictionary by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.FIELD_DICTIONARY.UPDATE_SUCCESS,
    type: BaseResponse<FieldDictionary>,
  })
  async updateFieldDictionary(
    @Param("id") id: string,
    @Body() dto: UpdateFieldDictionaryDto,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<FieldDictionary>> {
    const meta = extractMeta(req);

    const parsedDto = {
      ...dto,
      constraints:
        typeof dto.constraints === "string"
          ? JSON.parse(dto.constraints)
          : dto.constraints,
      widgetOptions:
        typeof dto.widgetOptions === "string"
          ? JSON.parse(dto.widgetOptions)
          : dto.widgetOptions,
      dataSourceConfig:
        typeof dto.dataSourceConfig === "string"
          ? JSON.parse(dto.dataSourceConfig)
          : dto.dataSourceConfig,

    };

    const field = await this.fieldDictionaryService.updateFieldDictionary({ ...parsedDto, id }, meta);

    const parsedResponse = {
      ...field,
      constraints:
        typeof field.constraints === "string" ? JSON.parse(field.constraints) : field.constraints,
      widgetOptions:
        typeof field.widgetOptions === "string"
          ? JSON.parse(field.widgetOptions)
          : field.widgetOptions,
      dataSourceConfig:
        typeof field.dataSourceConfig === "string"
          ? JSON.parse(field.dataSourceConfig)
          : field.dataSourceConfig,
    };
    return ResponseFactory.success(parsedResponse, ResponseMessages.FIELD_DICTIONARY.UPDATE_SUCCESS);
  }

  @Post("api-engine/field-dictionary-delete")
  @ApiOperation({ summary: "Delete a field dictionary by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.FIELD_DICTIONARY.DELETE_SUCCESS,
    type: BaseResponse<null>,
  })
  async deleteFieldDictionary(@Body() dto: DeleteDto, @Req() req: ExpressRequest
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.fieldDictionaryService.deleteFieldDictionary(dto, meta);

    return ResponseFactory.success(null, ResponseMessages.FIELD_DICTIONARY.DELETE_SUCCESS);
  }

  @Get("api-engine/field-dictionary")
  @ApiOperation({ summary: "List field-dictionary with filters, pagination and sort" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.FIELD_DICTIONARY.FETCH_SUCCESS,
    type: BaseResponse<{ items: FieldDictionaryDto[]; total: number }>,
  })
  async listFieldDictionary(
    @Query() query: ListFieldDictionaryDto
  ): Promise<BaseResponse<any>> {
    let {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      isActive = true,
      ...filters
    } = query;



    (filters as any).isActive = isActive;
    const result = await this.fieldDictionaryService.listFieldDictionary({
      page: Number(page),
      limit: Number(limit),
      filters,
      sortBy,
      sortOrder,
      dropdown,
    });
    const parsedItems = result.items.map((item: any) => ({
      ...item,
      constraints:
        typeof item.constraints === 'string'
          ? JSON.parse(item.constraints)
          : item.constraints,
      widgetOptions:
        typeof item.widgetOptions === 'string'
          ? JSON.parse(item.widgetOptions)
          : item.widgetOptions,
      dataSourceConfig:
        typeof item.dataSourceConfig === 'string'
          ? JSON.parse(item.dataSourceConfig)
          : item.dataSourceConfig,
    }));
    const { items = [], total = 0, currentPage = page, limit: responseLimit = limit, totalPages = 0 } = result;
    return ResponseFactory.success(
      { items: parsedItems, total, page: currentPage, limit: responseLimit, totalPages },

      ResponseMessages.FIELD_DICTIONARY.FETCH_SUCCESS
    );
  }

}
