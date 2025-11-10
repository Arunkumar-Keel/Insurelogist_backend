import { Controller, Get, Post, Body, Patch, Param, Delete, Query, Put } from '@nestjs/common';
import { SchemaDependencyService } from './schema-dependency.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateSchemaDependencyDto, ListSchemaDependencyDto, UpdateSchemaDependencyDto } from './dto/schema-dependency.dto';
import { SchemaDependency } from './interface/schema-dependency.interface';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

@Controller('schema-dependency')
export class SchemaDependencyController {
  constructor(private readonly schemaDependencyService: SchemaDependencyService) {}

  @Post("api-engine/schema-dependency")
      @ApiOperation({ summary: "Create a new Schema Overalay" })
      @ApiResponse({
        status: 201,
        description:ResponseMessages.CATEGORY.CREATE_SUCCESS,
        type: BaseResponse<CreateSchemaDependencyDto>,
      })
      async createSchemaDependency(
        @Body() dto: CreateSchemaDependencyDto
      ): Promise<BaseResponse<CreateSchemaDependencyDto>> {
        const category = await this.schemaDependencyService.createSchemaDependency(dto);
        return ResponseFactory.created(category, ResponseMessages.CATEGORY.CREATE_SUCCESS);
      }
    
    @Get("api-engine/schema-dependency/:id")
      @ApiOperation({ summary: "Get a  Key Value Category by ID" })
      @ApiResponse({
        status: 200,
        description: ResponseMessages.CATEGORY.CREATE_SUCCESS,
        type: BaseResponse<SchemaDependency>,
      })
      async getSchemaOveralay(
        @Param("id") id: string
      ): Promise<BaseResponse<SchemaDependency>> {
        const category = await this.schemaDependencyService.getSchemaDependency(id);
        return ResponseFactory.success(category, ResponseMessages.CATEGORY.FETCH_SUCCESS);
      }
    
      @Get("api-engine/schema-dependency")
      @ApiOperation({ summary: "List Schema Dependency with filters, pagination and sort" })
      @ApiResponse({
        status: 200,
        description: ResponseMessages.CATEGORY.FETCH_SUCCESS,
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
    
          ResponseMessages.CATEGORY.FETCH_SUCCESS
        );
      }
    
    
    
    
      @Put("api-engine/schema-dependency/:id")
      @ApiOperation({ summary: "Update a Schema Overalay  by ID" })
      @ApiResponse({
        status: 200,
        description:ResponseMessages.CATEGORY.UPDATE_SUCCESS,
        type: BaseResponse<UpdateSchemaDependencyDto>,
      })
      async updateSchemaDependency(
        @Param("id") id: string,
        @Body() dto: UpdateSchemaDependencyDto
      ): Promise<BaseResponse<UpdateSchemaDependencyDto>> {
        const updatedSchemaOveralay = await this.schemaDependencyService.updateSchemaDependency({
          ...dto,
          id: id,
        });
    
        return ResponseFactory.success<UpdateSchemaDependencyDto>(
          updatedSchemaOveralay,
          ResponseMessages.CATEGORY.UPDATE_SUCCESS
        );
      }
    
      @Post("api-engine/schema-dependency-delete")
      @ApiOperation({ summary: "Delete a Schema Overalay by ID" })
      @ApiResponse({
        status: 200,
        description:ResponseMessages.CATEGORY.DELETE_SUCCESS,
        type: BaseResponse<null>,
      })
      async deleteSchemaOveralay(@Body() dto: DeleteDto
      ): Promise<BaseResponse<null>> {
        await this.schemaDependencyService.deleteSchemaDependency(dto);
    
        return ResponseFactory.success(null, ResponseMessages.CATEGORY.DELETE_SUCCESS);
      }
}
