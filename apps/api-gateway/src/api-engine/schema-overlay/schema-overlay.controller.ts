import { Controller, Get, Post, Body, Param, Put, Query } from '@nestjs/common';
import { SchemaOverlayService } from './schema-overlay.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateSchemaOverlayDto, ListSchemaoverlay, UpdateSchemaOverlayDto } from './dto/schema-overlay.dto';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

@Controller()
export class SchemaOverlayController {
  constructor(private readonly schemaOverlayService: SchemaOverlayService) {}

   @Post("api-engine/schema-overlay")
     @ApiOperation({ summary: "Create a new Schema Overalay" })
     @ApiResponse({
       status: 201,
       description:ResponseMessages.SCHEMA_OVERLAY.CREATE_SUCCESS,
       type: BaseResponse<CreateSchemaOverlayDto>,
     })
     async createSchemaOverlay(
       @Body() dto: CreateSchemaOverlayDto
     ): Promise<BaseResponse<CreateSchemaOverlayDto>> {
       const category = await this.schemaOverlayService.createSchemaOverlay(dto);
       return ResponseFactory.created(category, ResponseMessages.SCHEMA_OVERLAY.CREATE_SUCCESS);
     }
   
   @Get("api-engine/schema-overlay/:id")
     @ApiOperation({ summary: "Get a  Schema Overlay by ID" })
     @ApiResponse({
       status: 200,
       description: ResponseMessages.SCHEMA_OVERLAY.CREATE_SUCCESS,
       type: BaseResponse<CreateSchemaOverlayDto>,
     })
     async getSchemaOveralay(
       @Param("id") id: string
     ): Promise<BaseResponse<CreateSchemaOverlayDto>> {
       const category = await this.schemaOverlayService.getSchemaOverlay(id);
       return ResponseFactory.success(category, ResponseMessages.SCHEMA_OVERLAY.FETCH_SUCCESS);
     }
   
     @Get("api-engine/schema-overlay")
     @ApiOperation({ summary: "List Schema Overalay with filters, pagination and sort" })
     @ApiResponse({
       status: 200,
       description: ResponseMessages.SCHEMA_OVERLAY.FETCH_SUCCESS,
       type: BaseResponse<{ items: CreateSchemaOverlayDto[]; total: number }>,
     })
     async listSchemaOveralay(
       @Query() query: ListSchemaoverlay
     ): Promise<BaseResponse<any>> {
       const {
         page,
         limit,
         sortBy,
         sortOrder,
         dropdown = false,
         ...filters
       } = query;
   
       const result = await this.schemaOverlayService.listSchemaOverlay({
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
   
         ResponseMessages.CATEGORY.FETCH_SUCCESS
       );
     }
   
   
   
   
     @Put("api-engine/schema-overlay/:id")
     @ApiOperation({ summary: "Update a Schema Overalay  by ID" })
     @ApiResponse({
       status: 200,
       description:ResponseMessages.SCHEMA_OVERLAY.UPDATE_SUCCESS,
       type: BaseResponse<UpdateSchemaOverlayDto>,
     })
     async updateSchemaOveralay(
       @Param("id") id: string,
       @Body() dto: UpdateSchemaOverlayDto
     ): Promise<BaseResponse<UpdateSchemaOverlayDto>> {
       const updatedSchemaOveralay = await this.schemaOverlayService.updateSchemaOverlay({
         ...dto,
         id: id,
       });
   
       return ResponseFactory.success<UpdateSchemaOverlayDto>(
         updatedSchemaOveralay,
         ResponseMessages.SCHEMA_OVERLAY.UPDATE_SUCCESS
       );
     }
   
     @Post("api-engine/schema-overlay-delete")
     @ApiOperation({ summary: "Delete a Schema Overalay by ID" })
     @ApiResponse({
       status: 200,
       description:ResponseMessages.SCHEMA_OVERLAY.DELETE_SUCCESS,
       type: BaseResponse<null>,
     })
     async deleteSchemaOveralay(@Body() dto: DeleteDto
     ): Promise<BaseResponse<null>> {
       await this.schemaOverlayService.deleteSchemaOverlay(dto);
   
       return ResponseFactory.success(null, ResponseMessages.SCHEMA_OVERLAY.DELETE_SUCCESS);
     }
   
}
