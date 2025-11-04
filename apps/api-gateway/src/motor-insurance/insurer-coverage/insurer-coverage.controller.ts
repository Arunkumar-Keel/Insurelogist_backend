import { Controller, Get, Post, Body, Param, Query, Put } from '@nestjs/common';
import { InsurerCoverageService } from './insurer-coverage.service';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import {
  CreateInsurerCoverageDto,
  DeleteInsurerCoverageDto,
  UpdateInsurerCoverageDto,
} from './dto/insurer-coverage.dto';
import { InsurerCoverageValue } from './interface/insurer-coverage.interface';
import { ListInsurerCoverageDto } from './dto/insurer-coverage.dto';

@Controller('reference')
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
  ): Promise<BaseResponse<InsurerCoverageValue>> {
    const coverage = await this.insurerCoverageService.createInsurerCoverage(dto);
    return ResponseFactory.created(coverage, 'Coverage created successfully');
  }

  @Get('insurer/coverage/:id')
  @ApiOperation({ summary: 'Get Coverage by ID' })
  @ApiResponse({
    status: 200,
    description: 'Coverage retrieved successfully',
    type: BaseResponse<InsurerCoverageValue>,
  })
  async getInsurerCoverage(@Param('id') id: string): Promise<BaseResponse<InsurerCoverageValue>> {
    const coverage = await this.insurerCoverageService.getInsurerCoverage(id);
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
  const {
    page = 1,
    limit = 10,
    sortBy,
    sortOrder,
    dropdown = false,
    searchTerm,
    gInsurerId,
    gProductId,
    gPolicyTypeId,
    ...filters
  } = query;

  const result = await this.insurerCoverageService.listInsurerCoverage({
    page: Number(page),
    limit: Number(limit),
    filters,
    sortBy,
    sortOrder,
    searchTerm,
    dropdown,
    gInsurerId,
    gProductId,
    gPolicyTypeId,
  });

  const {
    items = [],
    total = 0,
    currentPage = page,
    totalPages = Math.ceil(total / Number(limit)),
  } = result;

  return ResponseFactory.success(
    { items, total, page: currentPage, limit, totalPages },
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
  ): Promise<BaseResponse<InsurerCoverageValue>> {
    const updated = await this.insurerCoverageService.updateInsurerCoverage({ ...dto, id });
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
  ): Promise<BaseResponse<null>> {
    await this.insurerCoverageService.deleteInsurerCoverage(dto);
    return ResponseFactory.success(null, 'Deleted successfully');
  }
}
