import { Controller, Get, Post, Body, Param, Put, Query } from '@nestjs/common';
import { SchemaService } from './schema.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { SchemaBase } from './interface/schema.interface';
import { CreateSchemaDto, ListSchemaDto, UpdateSchemaDto } from './dto/schema.dto';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

@Controller()
export class SchemaController {
  constructor(private readonly schemaService: SchemaService) { }
  @Post("api-engine/schema")
  @ApiOperation({ summary: "Create a new schema" })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.SCHEMA.CREATE_SUCCESS,
    type: BaseResponse<SchemaBase>,
  })
  async createSchema(
    @Body() dto: CreateSchemaDto
  ): Promise<BaseResponse<SchemaBase>> {
    const field = await this.schemaService.createSchema(dto);
    console.log(field,"njnnjjnnjjnjnnj")
     const parsedResponse = {
      ...field,
     jsonSchema:
  typeof field.jsonSchema === "string"
    ? JSON.parse(field.jsonSchema)
    : field.jsonSchema,

    };
    return ResponseFactory.created(parsedResponse, ResponseMessages.SCHEMA.CREATE_SUCCESS);
  }


  @Get("api-engine/schema/:id")
  @ApiOperation({ summary: "Get a Schema by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.SCHEMA.FETCH_SUCCESS,
    type: BaseResponse<SchemaBase>,
  })
  async getSchema(
    @Param("id") id: string
  ): Promise<BaseResponse<SchemaBase>> {
    const keyValue = await this.schemaService.getSchema(id) as any;
    return ResponseFactory.success({
      ...keyValue,
      jsonSchema:  typeof keyValue.jsonSchema === 'string'
        ? JSON.parse(keyValue.jsonSchema)
        : keyValue.jsonSchema,
    }, ResponseMessages.SCHEMA.FETCH_SUCCESS);
  }
  @Put("api-engine/schema/:id")
  @ApiOperation({ summary: "Update a schema by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.SCHEMA.UPDATE_SUCCESS,
    type: BaseResponse<SchemaBase>,
  })
  async updateSchema(
    @Param("id") id: string,
    @Body() dto: UpdateSchemaDto
  ): Promise<BaseResponse<SchemaBase>> {
    
    const parsedDto = {
      ...dto,
      jsonSchema:
        typeof dto.jsonSchema === "string"
          ? JSON.parse(dto.jsonSchema)
          : dto.jsonSchema,
    

    };
    const field = await this.schemaService.updateSchema({ ...parsedDto, id });

    const parsedResponse = {
      ...field,
      jsonSchema:
        typeof field.jsonSchema === "string" ? JSON.parse(field.jsonSchema) : field.jsonSchema,

    };
    return ResponseFactory.success(parsedResponse, ResponseMessages.FIELD_DICTIONARY.UPDATE_SUCCESS);
  }

  @Post("api-engine/schema-delete")
  @ApiOperation({ summary: "Delete a Schema by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.SCHEMA.DELETE_SUCCESS,
    type: BaseResponse<null>,
  })
  async deleteFieldDictionary(@Body() dto: DeleteDto
  ): Promise<BaseResponse<null>> {
    await this.schemaService.deleteSchema(dto);

    return ResponseFactory.success(null, ResponseMessages.SCHEMA.DELETE_SUCCESS);
  }

  @Get("api-engine/schema")
  @ApiOperation({ summary: "List schema with filters, pagination and sort" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.SCHEMA.FETCH_SUCCESS,
    type: BaseResponse<{ items: SchemaBase[]; total: number }>,
  })
  async listSchema(
    @Query() query: ListSchemaDto
  ): Promise<BaseResponse<any>> {
    const {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;

    const result = await this.schemaService.listSchema({
      page: Number(page),
      limit: Number(limit),
      filters,
      sortBy,
      sortOrder,
      dropdown,
    });

    const parsedItems = result.items.map((item) => {
      let parsedJson = item.jsonSchema;

      if (typeof item.jsonSchema === 'string') {
        try {
          parsedJson = JSON.parse(item.jsonSchema);
        } catch {
          parsedJson = item.jsonSchema;
        }
      }

      return {
        ...item,
        jsonSchema: parsedJson,
      };
    });

    const {
      total = 0,
      currentPage = page,
      limit: responseLimit = limit,
      totalPages = 0,
    } = result;

    return ResponseFactory.success(
      { items: parsedItems, total, page: currentPage, limit: responseLimit, totalPages },
      ResponseMessages.SCHEMA.FETCH_SUCCESS,
    );
  }


}
