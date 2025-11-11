import { Controller, Get, Post, Body, Param, Query, Put } from '@nestjs/common';
import { SchemaBindingService } from './schema-binding.service';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { SchemaBinding } from './interface/schema-binding.interface';
import { CreateSchemaBindingDto } from './dto/schema-binding.dto';

@Controller('schema-binding')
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
      @Body() dto: CreateSchemaBindingDto
    ): Promise<BaseResponse<SchemaBinding>> {
      const field = await this.schemaBindingService.createSchemaBinding(dto);
     
      return ResponseFactory.created(field, ResponseMessages.SCHEMA.CREATE_SUCCESS);
    }
  
  
    // @Get("api-engine/schema/:id")
    // @ApiOperation({ summary: "Get a Schema by ID" })
    // @ApiResponse({
    //   status: 200,
    //   description: ResponseMessages.SCHEMA.FETCH_SUCCESS,
    //   type: BaseResponse<SchemaBinding>,
    // })
    // async getSchema(
    //   @Param("id") id: string
    // ): Promise<BaseResponse<SchemaBinding>> {
    //   const keyValue = await this.schemaBindingService.getSchema(id) as any;
    //   return ResponseFactory.success({
    //     ...keyValue,
    //     jsonSchema: keyValue.jsonSchema ? JSON.parse(keyValue.jsonSchema) : {},
    //   }, ResponseMessages.SCHEMA.FETCH_SUCCESS);
    // }
    // @Put("api-engine/schema/:id")
    // @ApiOperation({ summary: "Update a schema by ID" })
    // @ApiResponse({
    //   status: 200,
    //   description: ResponseMessages.SCHEMA.UPDATE_SUCCESS,
    //   type: BaseResponse<SchemaBinding>,
    // })
    // async updateSchema(
    //   @Param("id") id: string,
    //   @Body() dto: UpdateSchemaDto
    // ): Promise<BaseResponse<SchemaBinding>> {
    //   const field = await this.schemaBindingService.updateSchema({ ...dto, id });
  
    //   const parsedResponse = {
    //     ...field,
    //     jsonSchema:
    //       typeof field.jsonSchema === "string" ? JSON.parse(field.jsonSchema) : field.jsonSchema,
  
    //   };
    //   return ResponseFactory.success(parsedResponse, ResponseMessages.FIELD_DICTIONARY.UPDATE_SUCCESS);
    // }
  
    // @Post("api-engine/schema-delete")
    // @ApiOperation({ summary: "Delete a Schema by ID" })
    // @ApiResponse({
    //   status: 200,
    //   description: ResponseMessages.SCHEMA.DELETE_SUCCESS,
    //   type: BaseResponse<null>,
    // })
    // async deleteFieldDictionary(@Body() dto: DeleteDto
    // ): Promise<BaseResponse<null>> {
    //   await this.schemaBindingService.deleteSchema(dto);
  
    //   return ResponseFactory.success(null, ResponseMessages.SCHEMA.DELETE_SUCCESS);
    // }
  
    // @Get("api-engine/schema")
    // @ApiOperation({ summary: "List schema with filters, pagination and sort" })
    // @ApiResponse({
    //   status: 200,
    //   description: ResponseMessages.SCHEMA.FETCH_SUCCESS,
    //   type: BaseResponse<{ items: SchemaBinding[]; total: number }>,
    // })
    // async listSchema(
    //   @Query() query: ListSchemaDto
    // ): Promise<BaseResponse<any>> {
    //   const {
    //     page,
    //     limit,
    //     sortBy,
    //     sortOrder,
    //     dropdown = false,
    //     ...filters
    //   } = query;
  
    //   const result = await this.schemaBindingService.listSchema({
    //     page: Number(page),
    //     limit: Number(limit),
    //     filters,
    //     sortBy,
    //     sortOrder,
    //     dropdown,
    //   });
  
    //   const parsedItems = result.items.map((item) => {
    //     let parsedJson = item.jsonSchema;
  
    //     if (typeof item.jsonSchema === 'string') {
    //       try {
    //         parsedJson = JSON.parse(item.jsonSchema);
    //       } catch {
    //         parsedJson = item.jsonSchema;
    //       }
    //     }
  
    //     return {
    //       ...item,
    //       jsonSchema: parsedJson,
    //     };
    //   });
  
    //   const {
    //     total = 0,
    //     currentPage = page,
    //     limit: responseLimit = limit,
    //     totalPages = 0,
    //   } = result;
  
    //   return ResponseFactory.success(
    //     { items: parsedItems, total, page: currentPage, limit: responseLimit, totalPages },
    //     ResponseMessages.SCHEMA.FETCH_SUCCESS,
    //   );
    // }
  
  
}
