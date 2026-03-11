import { Controller, Get, Post, Body, Param, Put, Query, Req, UseGuards } from '@nestjs/common';
import { SchemaOverlayService } from './schema-overlay.service';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateSchemaOverlayDto, ListSchemaoverlay, UpdateSchemaOverlayDto } from './dto/schema-overlay.dto';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@Controller()
 @ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)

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
       @Body() dto: CreateSchemaOverlayDto,
       @Req() req: ExpressRequest,
     ): Promise<BaseResponse<CreateSchemaOverlayDto>> {
        const meta = extractMeta(req);
       const category = await this.schemaOverlayService.createSchemaOverlay(dto,meta);
       const parsedResponse = {
      ...category,
      overlaySchema: typeof category.overlaySchema === 'string'
        ? JSON.parse(category.overlaySchema): category.overlaySchema,
       };
    
       return ResponseFactory.created(parsedResponse, ResponseMessages.SCHEMA_OVERLAY.CREATE_SUCCESS);
     }
   
   @Get("api-engine/schema-overlay/:id")
     @ApiOperation({ summary: "Get a  Schema Overlay by ID" })
     @ApiResponse({
       status: 200,
       description: ResponseMessages.SCHEMA_OVERLAY.CREATE_SUCCESS,
       type: BaseResponse<CreateSchemaOverlayDto>,
     })
     async getSchemaOveralay(
       @Param("id") id: string,
        @Req() req: ExpressRequest
     ): Promise<BaseResponse<CreateSchemaOverlayDto>> {
          const meta = extractMeta(req);
       const category = await this.schemaOverlayService.getSchemaOverlay(id,meta);
      return ResponseFactory.success(
  {
    ...category,
    overlaySchema: typeof  category.overlaySchema === 'string'
     ? JSON.parse(category.overlaySchema)
        : category.overlaySchema,
  },
  ResponseMessages.SCHEMA_OVERLAY.FETCH_SUCCESS,
);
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
    const items = result.items.map((overlay) => ({
      ...overlay,
      overlaySchema: typeof overlay.overlaySchema === 'string'
        ? JSON.parse(overlay.overlaySchema)
        : overlay.overlaySchema,
    

    }));
       const {  total = 0, currentPage = page, limit: responseLimit = limit, totalPages = 0 } = result;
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
       @Body() dto: UpdateSchemaOverlayDto,
      @Req() req: ExpressRequest
     ): Promise<BaseResponse<UpdateSchemaOverlayDto>> {
        const meta = extractMeta(req);
       const parsedDto = {
      ...dto,
      overlaySchema:
        typeof dto.overlaySchema === "string"
          ? JSON.parse(dto.overlaySchema)
          : dto.overlaySchema,
      

    };
       const updatedSchemaOveralay = await this.schemaOverlayService.updateSchemaOverlay({
        ...parsedDto, id
       },meta);
  const parsedResponse = {
  ...updatedSchemaOveralay,
  overlaySchema:
    typeof updatedSchemaOveralay.overlaySchema === "string"
      ? JSON.parse(updatedSchemaOveralay.overlaySchema)
      : updatedSchemaOveralay.overlaySchema,
};


       return ResponseFactory.success<UpdateSchemaOverlayDto>(
         parsedResponse,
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
     async deleteSchemaOveralay(@Body() dto: DeleteDto, @Req() req: ExpressRequest
     ): Promise<BaseResponse<null>> {
        const meta = extractMeta(req);
       await this.schemaOverlayService.deleteSchemaOverlay(dto,meta);
   
       return ResponseFactory.success(null, ResponseMessages.SCHEMA_OVERLAY.DELETE_SUCCESS);
     }
   
}
