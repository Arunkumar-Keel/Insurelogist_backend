import { Controller, Get, Param, Query, Req, UseGuards } from '@nestjs/common';
import { TransformFnDictionaryService } from './transform-fn-dictionary.service';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { transformFnDictionary } from './interface/transform-fn-dictionary.interface';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { ListTransformFnDictionaryDto } from './dto/transform-fn-dictionary.dto';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
@Controller('api-engine')
@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class TransformFnDictionaryController {
  constructor(private readonly transformFnDictionaryService: TransformFnDictionaryService) { }

  @Get("transform-dictionary/:id")
  @ApiOperation({ summary: "Get a transform dictionary by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.TRANSFORM.FETCH_SUCCESS,
    type: BaseResponse<transformFnDictionary>,
  })
  async getTransformFnDictionary(
    @Param("id") id: string,
     @Req() req: ExpressRequest,
    
  ): Promise<BaseResponse<transformFnDictionary>> {
    const meta = extractMeta(req);
    const category = await this.transformFnDictionaryService.getTransformFnDictionary(id,meta);
    return ResponseFactory.success({
      ...category,
      sampleInput: typeof category.sampleInput === 'string'
        ? JSON.parse(category.sampleInput)
        : category.sampleInput,
      sampleOutput: typeof category.sampleOutput === 'string'
        ? JSON.parse(category.sampleOutput)
        : category.sampleOutput,
      configSchema: typeof category.configSchema === 'string'
        ? JSON.parse(category.configSchema)
        : category.configSchema,

    }, ResponseMessages.TRANSFORM.FETCH_SUCCESS);
  }


  @Get("transform-dictionary")
  @ApiOperation({ summary: "List Transform Dictionary with filters, pagination and sort" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.TRANSFORM.FETCH_SUCCESS,
    type: BaseResponse<{ items: transformFnDictionary[]; total: number }>,
  })
  async listTransformFnDictionary(
    @Query() query: ListTransformFnDictionaryDto
  ): Promise<BaseResponse<any>> {
    const {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;

    const result = await this.transformFnDictionaryService.listTransformFnDictionary({
      page: Number(page),
      limit: Number(limit),
      filters,
      sortBy,
      sortOrder,
      dropdown,
    });
    const items = result.items.map((transform) => ({
      ...transform,
      sampleInput: typeof transform.sampleInput === 'string'
        ? JSON.parse(transform.sampleInput)
        : transform.sampleInput,
      sampleOutput: typeof transform.sampleOutput === 'string'
        ? JSON.parse(transform.sampleOutput)
        : transform.sampleOutput,
      configSchema: typeof transform.configSchema === 'string'
        ? JSON.parse(transform.configSchema)
        : transform.configSchema,

    }));

    return ResponseFactory.success(
      {
        items: items,
        total: result.total,
        page: result.currentPage,
        limit: result.limit,
        totalPages: result.totalPages,
      },
      ResponseMessages.TRANSFORM.FETCH_SUCCESS
    );
  }


}
