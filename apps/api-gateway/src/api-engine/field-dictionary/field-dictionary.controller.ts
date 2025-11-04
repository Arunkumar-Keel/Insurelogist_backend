import { Controller, Get, Post, Body, Param, Put, Query } from '@nestjs/common';
import { FieldDictionaryService } from './field-dictionary.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { FieldDictionaryDto, ListFieldDictionaryDto, UpdateFieldDictionaryDto } from './dto/field-dictionary.dto';
import { FieldDictionary } from './interface/field-dictionary.interface';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

@Controller('reference')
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
    @Body() dto: FieldDictionaryDto
  ): Promise<BaseResponse<FieldDictionary>> {
    const field = await this.fieldDictionaryService.createFieldDictionary(dto);
    const parsedResponse = {
      ...field,
      constraints:
        typeof field.constraints === "string" ? JSON.parse(field.constraints) : field.constraints,
      widgetOptions:
        typeof field.widgetOptions === "string"
          ? JSON.parse(field.widgetOptions)
          : field.widgetOptions,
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
    @Param("id") id: string
  ): Promise<BaseResponse<FieldDictionary>> {
    const keyValue = await this.fieldDictionaryService.getFieldDictionary(id) as any;
    return ResponseFactory.success({
      ...keyValue,
      constraints: keyValue.constraints ? JSON.parse(keyValue.constraints) : {},
      widgetOptions: keyValue.widgetOptions ? JSON.parse(keyValue.widgetOptions) : {},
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
    @Body() dto: UpdateFieldDictionaryDto
  ): Promise<BaseResponse<FieldDictionary>> {
    const field = await this.fieldDictionaryService.updateFieldDictionary({ ...dto, id });

    const parsedResponse = {
      ...field,
      constraints:
        typeof field.constraints === "string" ? JSON.parse(field.constraints) : field.constraints,
      widgetOptions:
        typeof field.widgetOptions === "string"
          ? JSON.parse(field.widgetOptions)
          : field.widgetOptions,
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
  async deleteFieldDictionary(@Body() dto: DeleteDto
  ): Promise<BaseResponse<null>> {
    await this.fieldDictionaryService.deleteFieldDictionary(dto);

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
    const {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;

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
    }));
    const { items = [], total = 0, currentPage = page, limit: responseLimit = limit, totalPages = 0 } = result;
    return ResponseFactory.success(
      { items: parsedItems, total, page: currentPage, limit: responseLimit, totalPages },

      ResponseMessages.FIELD_DICTIONARY.FETCH_SUCCESS
    );
  }

}
