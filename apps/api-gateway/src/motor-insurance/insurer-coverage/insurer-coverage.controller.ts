import { Controller, Get, Post, Body, Param, Query, Put, Req, UseGuards } from '@nestjs/common';
import { InsurerCoverageService } from './insurer-coverage.service';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import {
  CreateInsurerCoverageDto,
  DeleteInsurerCoverageDto,
  UpdateInsurerCoverageDto,
  ListInsurerCoverageDto
} from './dto/insurer-coverage.dto';
import { InsurerCoverageValue } from './interface/insurer-coverage.interface';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@Controller('reference')
 @ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class InsurerCoverageController {
  constructor(private readonly insurerCoverageService: InsurerCoverageService) {}

  @Post('insurer/coverage')
  @ApiOperation({ summary: 'Create a new Coverage' })
  @ApiResponse({
    status: 201,
    description: 'Coverage created successfully',
    type: BaseResponse<CreateInsurerCoverageDto>,
  })
  async createInsurerCoverage(
    @Body() dto: CreateInsurerCoverageDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<InsurerCoverageValue>> {
    const meta = extractMeta(req);
    const coverage = await this.insurerCoverageService.createInsurerCoverage(dto,meta);
    return ResponseFactory.created(coverage, 'Coverage created successfully');
  }

  @Get('insurer/coverage/:id')
  @ApiOperation({ summary: 'Get Coverage by ID' })
  @ApiResponse({
    status: 200,
    description: 'Coverage retrieved successfully',
    type: BaseResponse<InsurerCoverageValue>,
  })
  async getInsurerCoverage(@Param('id') id: string,    @Req() req: ExpressRequest
): Promise<BaseResponse<InsurerCoverageValue>> {
    const meta = extractMeta(req);
    const coverage = await this.insurerCoverageService.getInsurerCoverage(id,meta);
    return ResponseFactory.success(coverage, 'Coverage retrieved successfully');
  }

@Get('insurer/coverage')
@ApiOperation({ summary: 'List Coverages with pagination' })
@ApiResponse({
  status: 200,
  description: 'Coverages list retrieved successfully',
  type: BaseResponse<{ items: InsurerCoverageValue[]; total: number }>,
})
async listInsurerCoverage(
  @Query() query: ListInsurerCoverageDto,
): Promise<BaseResponse<any>> {
  let {
    page,
    limit,
    sortBy,
    sortOrder,
    dropdown = false,
    isActive = true,
    ...filters
  } = query;

  // Validate and sanitize pagination
  const validatedPage = Math.max(1, Number(page) || 1);
  const validatedLimit = Math.max(1, Number(limit) || 10);

  const result = await this.insurerCoverageService.listInsurerCoverage({
    page: validatedPage,
    limit: validatedLimit,
    filters: {
      ...filters,
      ...(isActive !== undefined && { isActive }),
    },
    sortBy,
    sortOrder,
    dropdown,
  });

  const {
    items = [],
    total = 0,
    currentPage = validatedPage,
    totalPages = Math.ceil(total / validatedLimit),
  } = result;

  return ResponseFactory.success(
    { items, total, page: currentPage, limit: validatedLimit, totalPages },
    'Coverages list retrieved successfully',
  );
}



  @Put('insurer/coverage/:id')
  @ApiOperation({ summary: 'Update Coverage by ID' })
  @ApiResponse({
    status: 200,
    description: 'Coverage updated successfully',
    type: BaseResponse<InsurerCoverageValue>,
  })
  async updateInsurerCoverage(
    @Param('id') id: string,
    @Body() dto: UpdateInsurerCoverageDto,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<InsurerCoverageValue>> {
     const meta = extractMeta(req);
    const updated = await this.insurerCoverageService.updateInsurerCoverage({ ...dto, id },meta);
    return ResponseFactory.success(updated, 'Coverage updated successfully');
  }

  @Post('insurer/coverage-delete')
  @ApiOperation({ summary: 'Delete Coverages by ID(s)' })
  @ApiResponse({
    status: 200,
    description: 'Coverages deleted successfully',
    type: BaseResponse<null>,
  })
  async deleteInsurerCoverage(
    @Body() dto: DeleteInsurerCoverageDto,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.insurerCoverageService.deleteInsurerCoverage(dto,meta);
    return ResponseFactory.success(null, 'Deleted successfully');
  }
}
