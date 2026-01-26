import { Controller, Get, Post, Body, Param, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateGeneralDistrictDto, UpdateGeneralDistrictDto, SearchGeneralDistrictDto, ListGeneralDistrictDto } from './dto/district.dto';
import { GeneralDistrict } from './interfaces/general-district.interface';
import { DistrictService } from './district.service';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@Controller("reference")

export class DistrictController {
  constructor(private readonly districtService: DistrictService) { }

  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post("general/district")
  @ApiOperation({ summary: "Create a new District" })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.GENERAL_DISTRICT.CREATE_SUCCESS,
    type: BaseResponse<CreateGeneralDistrictDto>,
  })


  async createGeneralDistrict(
    @Body() dto: CreateGeneralDistrictDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<GeneralDistrict>> {
    const meta = extractMeta(req);
    const district = await this.districtService.createGeneralDistrict(dto, meta);
    return ResponseFactory.created(district, ResponseMessages.GENERAL_DISTRICT.CREATE_SUCCESS);
  }




  // Get DistrictList by ID
  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Get("general/district/:id")
  @ApiOperation({ summary: "Get a  District by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERAL_DISTRICT.FETCH_SUCCESS,
    type: BaseResponse<GeneralDistrict>,
  })
  async getDistrict(
    @Param("id") id: string,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<GeneralDistrict>> {
    const meta = extractMeta(req);
    const district = await this.districtService.getDistrict(id, meta);
    return ResponseFactory.success(district, ResponseMessages.GENERAL_DISTRICT.FETCH_SUCCESS);
  }

  // List District with pagination
  @Get("general/district")
  @ApiOperation({ summary: "District List with pagination" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERAL_DISTRICT.FETCH_SUCCESS,
    type: BaseResponse<{ items: GeneralDistrict[]; total: number }>,
  })
  async listDistrict(
    @Query() query: ListGeneralDistrictDto
  ): Promise<BaseResponse<any>> {
    const {
      page,
      limit,
      sortBy = "createdAt",
      sortOrder = "desc",
      searchTerm,
      dropdown = false,
      stateId,
      isActive,
    } = query;
    const { items, total, currentPage, totalPages, limit: usedLimit } =
      await this.districtService.listDistrict(
        {
          page: Number(page),
          limit: Number(limit),
          searchTerm,
          stateId,
          isActive,
        },
        sortBy,
        sortOrder,
        searchTerm,
        dropdown
      );
    return ResponseFactory.success(
      {
        items,
        total,
        page: currentPage,
        limit: usedLimit ?? limit,
        totalPages,
      },
      ResponseMessages.GENERAL_DISTRICT.FETCH_SUCCESS
    );
  }




  // Update District
  
  @Put("general/district/:id")
  @ApiOperation({ summary: "Update a District by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERAL_DISTRICT.UPDATE_SUCCESS,
    type: BaseResponse<GeneralDistrict>,
  })
  async updateDistrict(
    @Param("id") id: string,
    @Body() dto: UpdateGeneralDistrictDto,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<GeneralDistrict>> {
    const meta = extractMeta(req);
    const updated = await this.districtService.updateDistrict({ ...dto, id }, meta);
    return ResponseFactory.success(updated, ResponseMessages.GENERAL_DISTRICT.UPDATE_SUCCESS);
  }

  // Delete District
  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post("general/district-delete")
  @ApiOperation({ summary: "Delete a District by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERAL_DISTRICT.DELETE_SUCCESS,
    type: BaseResponse<null>,
  })
  async deleteDistrict(
    @Body() dto: DeleteDto,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.districtService.deleteDistrict(dto, meta);
    return ResponseFactory.success(null, ResponseMessages.GENERAL_DISTRICT.DELETE_SUCCESS);
  }

  @Post("general/district-search")
  @ApiOperation({ summary: "Create a District Search" })
  @ApiResponse({
    status: 201,
    description: "District retrieved successfully",
    type: BaseResponse<GeneralDistrict>,
  })
  async districtSearch(
    @Body() searchDto: SearchGeneralDistrictDto,
  ): Promise<BaseResponse<{ items: SearchGeneralDistrictDto[]; total: number }>> {

    const result = await this.districtService.districtSearch(searchDto);
    return ResponseFactory.success(result, 'Search results retrieved successfully');
  }
}
