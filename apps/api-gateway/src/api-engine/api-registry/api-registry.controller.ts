import { Controller, Get, Post, Body, Param, Req, Put, Query, UseGuards } from '@nestjs/common';
import { ApiRegistryService } from './api-registry.service';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { ApiRegistry } from './interface/api-registry.interface';
import { CreateApiRegistryDto, ListApiRegistryDto, UpdateApiRegistryDto } from './dto/api-registry.dto';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@Controller()
@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class ApiRegistryController {
  constructor(private readonly apiRegistryService: ApiRegistryService) {}

   @Post("api-engine/api-registry")
      @ApiOperation({ summary: "Create a new api registry" })
      @ApiResponse({
        status: 201,
        description: ResponseMessages.API_REGISTRY.CREATE_SUCCESS,
        type: BaseResponse<ApiRegistry>,
      })
      async createApiRegistry(
        @Body() dto: CreateApiRegistryDto,
        @Req() req: ExpressRequest,
      ): Promise<BaseResponse<ApiRegistry>> {
         const meta = extractMeta(req);
        const field = await this.apiRegistryService.createApiRegistry(dto,meta);
       
        return ResponseFactory.created(field, ResponseMessages.API_REGISTRY.CREATE_SUCCESS);
      }
    
    
      @Get("api-engine/api-registry/:id")
      @ApiOperation({ summary: "Get a api registry by ID" })
      @ApiResponse({
        status: 200,
        description: ResponseMessages.API_REGISTRY.FETCH_SUCCESS,
        type: BaseResponse<ApiRegistry>,
      })
      async getApiRegistry(
        @Param("id") id: string,
        @Req() req: ExpressRequest
  
      ): Promise<BaseResponse<ApiRegistry>> {
        const meta = extractMeta(req);
        const keyValue = await this.apiRegistryService.getApiRegistry(id,meta);
        return ResponseFactory.success({
          ...keyValue,
        }, ResponseMessages.API_REGISTRY.FETCH_SUCCESS);
      }
      @Put("api-engine/api-registry/:id")
      @ApiOperation({ summary: "Update a api registry by ID" })
      @ApiResponse({
        status: 200,
        description: ResponseMessages.API_REGISTRY.UPDATE_SUCCESS,
        type: BaseResponse<ApiRegistry>,
      })
      async updateApiRegistry(
        @Param("id") id: string,
        @Body() dto: UpdateApiRegistryDto,
        @Req() req: ExpressRequest
      ): Promise<BaseResponse<ApiRegistry>> {
       const meta = extractMeta(req);
        const field = await this.apiRegistryService.updateApiRegistry({ ...dto, id },meta);
        return ResponseFactory.success(field, ResponseMessages.API_REGISTRY.UPDATE_SUCCESS);
      }
    
      @Post("api-engine/api-registry-delete")
      @ApiOperation({ summary: "Delete a api registry by ID" })
      @ApiResponse({
        status: 200,
        description: ResponseMessages.API_REGISTRY.DELETE_SUCCESS,
        type: BaseResponse<null>,
      })
      async deleteApiRegistry(@Body() dto: DeleteDto,@Req() req: ExpressRequest
      ): Promise<BaseResponse<null>> {
        const meta = extractMeta(req);
        await this.apiRegistryService.deleteApiRegistry(dto,meta);
    
        return ResponseFactory.success(null, ResponseMessages.API_REGISTRY.DELETE_SUCCESS);
      }
    
      @Get("api-engine/api-registry")
      @ApiOperation({ summary: "List api registry with filters, pagination and sort" })
      @ApiResponse({
        status: 200,
        description: ResponseMessages.API_REGISTRY.FETCH_SUCCESS,
        type: BaseResponse<{ items: ApiRegistry[]; total: number }>,
      })
      async listApiRegistry(@Query() query: ListApiRegistryDto) {
      const {
        page,
        limit,
        sortBy,
        sortOrder,
       ...filters
      } = query;
  
      const result = await this.apiRegistryService.listApiRegistry({
        page: Number(page),
        limit: Number(limit),
        filters,
        sortBy,
        
      });
  
      return ResponseFactory.success(
        {
          items: result.items,           
          total: result.total,
          page: result.currentPage,
          limit: result.limit,
          totalPages: result.totalPages,
        },
        ResponseMessages.API_REGISTRY.FETCH_SUCCESS,
      );
    }
    
}
