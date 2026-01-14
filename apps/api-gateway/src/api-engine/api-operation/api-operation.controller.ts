import { Controller, Get, Post, Body, Param, Req, Put, Query, UseGuards } from '@nestjs/common';
import { ApiOperationService } from './api-operation.service';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { ApiOperationValue } from './interface/api-operation.interface';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { CreateApiOperationDto, ListApiOperationDto, UpdateApiOperationDto } from './dto/api-operation.dto';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@Controller()
@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class ApiOperationController {
  constructor(private readonly apiOperationService: ApiOperationService) { }

  @Post("api-engine/api-operation")
  @ApiOperation({ summary: "Create a new api operation" })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.API_OPERATION.CREATE_SUCCESS,
    type: BaseResponse<ApiOperationValue>,
  })
  async createApiOperation(
    @Body() dto: CreateApiOperationDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<ApiOperationValue>> {
    const meta = extractMeta(req);
    const field = await this.apiOperationService.createApiOperation(dto, meta);
    const parsedResponse = {
      ...field,
      headersConfig: typeof field.headersConfig === 'string'
        ? JSON.parse(field.headersConfig)
        : field.headersConfig,
      payloadExample: typeof field.payloadExample === 'string'
        ? JSON.parse(field.payloadExample)
        : field.payloadExample,
    };
    return ResponseFactory.created(parsedResponse, ResponseMessages.API_OPERATION.CREATE_SUCCESS);
  }


  @Get("api-engine/api-operation/:id")
  @ApiOperation({ summary: "Get a api operation by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.API_OPERATION.FETCH_SUCCESS,
    type: BaseResponse<ApiOperationValue>,
  })
  async getApiOperation(
    @Param("id") id: string,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<ApiOperationValue>> {
    const meta = extractMeta(req);
    const apioperation = await this.apiOperationService.getApiOperation(id, meta);
    return ResponseFactory.success({
      ...apioperation,
      headersConfig: typeof apioperation.headersConfig === 'string'
        ? JSON.parse(apioperation.headersConfig)
        : apioperation.headersConfig,
      payloadExample: typeof apioperation.payloadExample === 'string'
        ? JSON.parse(apioperation.payloadExample)
        : apioperation.payloadExample,

    }, ResponseMessages.API_OPERATION.FETCH_SUCCESS);
  }
  @Put("api-engine/api-operation/:id")
  @ApiOperation({ summary: "Update a Api operation by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.API_OPERATION.UPDATE_SUCCESS,
    type: BaseResponse<ApiOperationValue>,
  })
  @Put("api-engine/api-operation/:id")
  @ApiOperation({ summary: "Update an Api Operation by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.API_OPERATION.UPDATE_SUCCESS,
    type: BaseResponse<ApiOperationValue>,
  })
  async updateApiOperation(
    @Param("id") id: string,
    @Body() dto: UpdateApiOperationDto,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<ApiOperationValue>> {
    const meta = extractMeta(req);

    const parsedDto = {
      ...dto,
      headersConfig:
        typeof dto.headersConfig === "string"
          ? JSON.parse(dto.headersConfig)
          : dto.headersConfig,
      payloadExample:
        typeof dto.payloadExample === "string"
          ? JSON.parse(dto.payloadExample)
          : dto.payloadExample,

    };

    const field = await this.apiOperationService.updateApiOperation(
      { ...parsedDto, id },
      meta
    );

    const parsedResponse = {
      ...field,
      headersConfig:
        typeof field.headersConfig === "string"
          ? JSON.parse(field.headersConfig)
          : field.headersConfig,
      payloadExample:
        typeof field.payloadExample === "string"
          ? JSON.parse(field.payloadExample)
          : field.payloadExample,

    };

    return ResponseFactory.success(
      parsedResponse,
      ResponseMessages.API_OPERATION.UPDATE_SUCCESS
    );
  }


  @Post("api-engine/api-operation-delete")
  @ApiOperation({ summary: "Delete a api operation by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.API_OPERATION.DELETE_SUCCESS,
    type: BaseResponse<null>,
  })
  async deleteApiOperation(@Body() dto: DeleteDto, @Req() req: ExpressRequest
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.apiOperationService.deleteApiOperation(dto, meta);

    return ResponseFactory.success(null, ResponseMessages.API_OPERATION.DELETE_SUCCESS);
  }

  @Get("api-engine/api-operation")
  @ApiOperation({ summary: "List delete ApiOperation with filters, pagination and sort" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.API_OPERATION.FETCH_SUCCESS,
    type: BaseResponse<{ items: ApiOperationValue[]; total: number }>,
  })
  async listApiOperation(@Query() query: ListApiOperationDto) {
    const {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;

    const result = await this.apiOperationService.listApiOperation({
      page: Number(page),
      limit: Number(limit),
      filters,
      sortBy,
      sortOrder,
      dropdown,
    });
    const items = result.items.map((apioperation) => ({
      ...apioperation,
      headersConfig: typeof apioperation.headersConfig === 'string'
        ? JSON.parse(apioperation.headersConfig)
        : apioperation.headersConfig,
      payloadExample: typeof apioperation.payloadExample === 'string'
        ? JSON.parse(apioperation.payloadExample)
        : apioperation.payloadExample,

    }));
    return ResponseFactory.success(
      {
        items: items,
        total: result.total,
        page: result.currentPage,
        limit: result.limit,
        totalPages: result.totalPages,
      },
      ResponseMessages.API_OPERATION.FETCH_SUCCESS,
    );
  }

}
