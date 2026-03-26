import { Body, Controller, Get, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiEndpointsService } from './api-endpoints.service';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { ApiEndPoint } from './interface/api-endpoints.interface';
import { CreateApiEndPointDto, ListApiEndPointDto, UpdateApiEndPointDto } from './dto/api-endpoint.dto';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@Controller()
@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class ApiEndpointsController {
  constructor(private readonly apiEndpointsService: ApiEndpointsService) { }
  @Post("api-engine/api-endpoint")
  @ApiOperation({ summary: "Create a new api endpoint" })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.API_ENDPOINT.CREATE_SUCCESS,
    type: BaseResponse<ApiEndPoint>,
  })
  async createApiEndPoint(
    @Body() dto: CreateApiEndPointDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<ApiEndPoint>> {
    const meta = extractMeta(req);
    const field = await this.apiEndpointsService.createApiEndPoint(dto, meta);
    const parsedResponse = {
      ...field,
      operationsConfig: typeof field.operationsConfig === 'string'
        ? JSON.parse(field.operationsConfig)
        : field.operationsConfig,
      authConfig: typeof field.authConfig === 'string'
        ? JSON.parse(field.authConfig)
        : field.authConfig,
      rateLimitConfig: typeof field.rateLimitConfig === 'string'
        ? JSON.parse(field.rateLimitConfig)
        : field.rateLimitConfig,
      retryPolicy: typeof field.retryPolicy === 'string'
        ? JSON.parse(field.retryPolicy)
        : field.retryPolicy,
    };
    return ResponseFactory.created(parsedResponse, ResponseMessages.API_ENDPOINT.CREATE_SUCCESS);
  }


  @Get("api-engine/api-endpoint/:id")
  @ApiOperation({ summary: "Get a api endpoint by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.API_ENDPOINT.FETCH_SUCCESS,
    type: BaseResponse<ApiEndPoint>,
  })
  async getApiEndPoint(
    @Param("id") id: string,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<ApiEndPoint>> {
    const meta = extractMeta(req);
    const apiendpoint = await this.apiEndpointsService.getApiEndPoint(id, meta);
    return ResponseFactory.success({
      ...apiendpoint,
      operationsConfig: typeof apiendpoint.operationsConfig === 'string'
        ? JSON.parse(apiendpoint.operationsConfig)
        : apiendpoint.operationsConfig,
      authConfig: typeof apiendpoint.authConfig === 'string'
        ? JSON.parse(apiendpoint.authConfig)
        : apiendpoint.authConfig,
      rateLimitConfig: typeof apiendpoint.rateLimitConfig === 'string'
        ? JSON.parse(apiendpoint.rateLimitConfig)
        : apiendpoint.rateLimitConfig,
      retryPolicy: typeof apiendpoint.retryPolicy === 'string'
        ? JSON.parse(apiendpoint.retryPolicy)
        : apiendpoint.retryPolicy,
    }, ResponseMessages.API_ENDPOINT.FETCH_SUCCESS);
  }
  @Put("api-engine/api-endpoint/:id")
  @ApiOperation({ summary: "Update a Api EndPoint by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.API_ENDPOINT.UPDATE_SUCCESS,
    type: BaseResponse<ApiEndPoint>,
  })
  @Put("api-engine/api-endpoint/:id")
  @ApiOperation({ summary: "Update an Api EndPoint by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.API_ENDPOINT.UPDATE_SUCCESS,
    type: BaseResponse<ApiEndPoint>,
  })
  async updateApiEndPoint(
    @Param("id") id: string,
    @Body() dto: UpdateApiEndPointDto,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<ApiEndPoint>> {
    const meta = extractMeta(req);

    const parsedDto = {
      ...dto,
      operationsConfig:
        typeof dto.operationsConfig === "string"
          ? JSON.parse(dto.operationsConfig)
          : dto.operationsConfig,
      authConfig:
        typeof dto.authConfig === "string"
          ? JSON.parse(dto.authConfig)
          : dto.authConfig,
      rateLimitConfig:
        typeof dto.rateLimitConfig === "string"
          ? JSON.parse(dto.rateLimitConfig)
          : dto.rateLimitConfig,
      retryPolicy:
        typeof dto.retryPolicy === "string"
          ? JSON.parse(dto.retryPolicy)
          : dto.retryPolicy,
    };

    const field = await this.apiEndpointsService.updateApiEndPoint(
      { ...parsedDto, id },
      meta
    );

    const parsedResponse = {
      ...field,
      operationsConfig:
        typeof field.operationsConfig === "string"
          ? JSON.parse(field.operationsConfig)
          : field.operationsConfig,
      authConfig:
        typeof field.authConfig === "string"
          ? JSON.parse(field.authConfig)
          : field.authConfig,
      rateLimitConfig:
        typeof field.rateLimitConfig === "string"
          ? JSON.parse(field.rateLimitConfig)
          : field.rateLimitConfig,
      retryPolicy:
        typeof field.retryPolicy === "string"
          ? JSON.parse(field.retryPolicy)
          : field.retryPolicy,
    };

    return ResponseFactory.success(
      parsedResponse,
      ResponseMessages.API_ENDPOINT.UPDATE_SUCCESS
    );
  }


  @Post("api-engine/api-endpoint-delete")
  @ApiOperation({ summary: "Delete a api endpoint by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.API_ENDPOINT.DELETE_SUCCESS,
    type: BaseResponse<null>,
  })
  async deleteApiEndpoint(@Body() dto: DeleteDto, @Req() req: ExpressRequest
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.apiEndpointsService.deleteApiEndPoint(dto, meta);

    return ResponseFactory.success(null, ResponseMessages.API_ENDPOINT.DELETE_SUCCESS);
  }

  @Get("api-engine/api-endpoint")
  @ApiOperation({ summary: "List delete ApiEndpoint with filters, pagination and sort" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.API_ENDPOINT.FETCH_SUCCESS,
    type: BaseResponse<{ items: ApiEndPoint[]; total: number }>,
  })
  async listApiEndpoint(@Query() query: ListApiEndPointDto) {
    const {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;
    const result = await this.apiEndpointsService.listApiEndPoint({
      page: Number(page),
      limit: Number(limit),
      filters,
      sortBy,
      sortOrder,
      dropdown,
    });
    const items = result.items.map((apiendpoint) => ({
      ...apiendpoint,
      operationsConfig: typeof apiendpoint.operationsConfig === 'string'
        ? JSON.parse(apiendpoint.operationsConfig)
        : apiendpoint.operationsConfig,
      authConfig: typeof apiendpoint.authConfig === 'string'
        ? JSON.parse(apiendpoint.authConfig)
        : apiendpoint.authConfig,
      rateLimitConfig: typeof apiendpoint.rateLimitConfig === 'string'
        ? JSON.parse(apiendpoint.rateLimitConfig)
        : apiendpoint.rateLimitConfig,
      retryPolicy: typeof apiendpoint.retryPolicy === 'string'
        ? JSON.parse(apiendpoint.retryPolicy)
        : apiendpoint.retryPolicy,
    }));
    return ResponseFactory.success(
      {
        items: items,
        total: result.total,
        page: result.currentPage,
        limit: result.limit,
        totalPages: result.totalPages,
      },
      ResponseMessages.API_ENDPOINT.FETCH_SUCCESS,
    );
  }

}
