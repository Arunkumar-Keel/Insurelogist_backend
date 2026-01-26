import { Controller, Get, Post, Body, Param, Put, Query, Req, UseGuards } from '@nestjs/common';
import { CoverageService } from './coverage.service';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateGeneralCoveragesDto, ListGeneralCoveragesDto, SearchGeneralCoverageDto, UpdateCoveragedto } from './dto/coverage.dto';
import { CoverageValue } from '../interfaces/coverage.interface';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@Controller("reference")

export class CoverageController {
  constructor(private readonly coverageService: CoverageService) { }


  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post("general/coverage")
  @ApiOperation({ summary: "Create a new Coverage" })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.GENERAL_COVERAGE.CREATE_SUCCESS,
    type: BaseResponse<CreateGeneralCoveragesDto>,
  })
  async createGeneralCoverage(
    @Body() dto: CreateGeneralCoveragesDto,
    @Req() req: ExpressRequest,

  ): Promise<BaseResponse<CoverageValue>> {
    const meta = extractMeta(req);
    const Coverages = await this.coverageService.createGeneralCoverage(dto, meta);
    return ResponseFactory.created(Coverages, ResponseMessages.GENERAL_COVERAGE.CREATE_SUCCESS);
  }




  // Get CoveragesList by ID
 
  @Get("general/coverage/:id")
  @ApiOperation({ summary: "Get a  Coverage by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERAL_COVERAGE.FETCH_SUCCESS,
    type: BaseResponse<CoverageValue>,
  })
  async getGeneralCoverage(
    @Param("id") id: string,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<CoverageValue>> {
    const meta = extractMeta(req);
    const Coverages = await this.coverageService.getGeneralCoverage(id, meta);
    return ResponseFactory.success(Coverages, ResponseMessages.GENERAL_COVERAGE.FETCH_SUCCESS);
  }

  // List Coverages with pagination
  @Get("general/coverage")
  @ApiOperation({ summary: "Coverages List with pagination" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERAL_COVERAGE.FETCH_SUCCESS,
    type: BaseResponse<{ items: CoverageValue[]; total: number }>,
  })

  async listGeneralCoverage(
    @Query() query: ListGeneralCoveragesDto
  ): Promise<BaseResponse<any>> {
    const {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;

    const result = await this.coverageService.listGeneralCoverage({
      page: Number(page),
      limit: Number(limit),
      filters,
      sortBy,
      sortOrder,
      dropdown,
    });
    const pageNum = Number(page ?? 0);
    const limitNum = Number(limit ?? 0);
    const { items = [], total = 0, currentPage = pageNum, totalPages = Math.ceil(total / limitNum) } = result;

    return ResponseFactory.success(
      {
        items,
        total,
        page: currentPage,
        limit,
        totalPages,
      },
      ResponseMessages.GENERAL_COVERAGE.FETCH_SUCCESS
    );
  }



  // Update Coverages
  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Put("general/coverage/:id")
  @ApiOperation({ summary: "Update a Coverages by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERAL_COVERAGE.UPDATE_SUCCESS,
    type: BaseResponse<CoverageValue>,
  })
  async updateGeneralCoverage(
    @Param("id") id: string,
    @Body() dto: UpdateCoveragedto,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<CoverageValue>> {
    const meta = extractMeta(req);
    const updated = await this.coverageService.updateGeneralCoverage({ ...dto, id }, meta);
    return ResponseFactory.success(updated, ResponseMessages.GENERAL_COVERAGE.UPDATE_SUCCESS
    );
  }

  // Delete Coverages
  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post("general/coverage-delete")
  @ApiOperation({ summary: "Delete a Coverages by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERAL_COVERAGE.DELETE_SUCCESS,
    type: BaseResponse<null>,
  })
  async deleteGeneralCoverage(
    @Body() dto: DeleteDto,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.coverageService.deleteGeneralCoverage(dto, meta);
    return ResponseFactory.success(null, ResponseMessages.GENERAL_COVERAGE.DELETE_SUCCESS);
  }
  // Coverages Search
  @Post("motor/coverage-search")
  @ApiOperation({ summary: "Create a Coverage Search" })
  @ApiResponse({
    status: 201,
    description: "Coverages retrieved successfully",
    type: BaseResponse<CoverageValue>,
  })
  async coverageSearch(
    @Body() searchDto: SearchGeneralCoverageDto,
  ): Promise<BaseResponse<{ items: SearchGeneralCoverageDto[]; total: number }>> {

    const result = await this.coverageService.coverageSearch(searchDto);
    return ResponseFactory.success(result, 'Search results retrieved successfully');
  }

}
