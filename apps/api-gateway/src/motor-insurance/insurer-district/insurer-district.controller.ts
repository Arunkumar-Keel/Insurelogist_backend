import { Controller, Get, Post, Body, Param, Query, Put, Req, UseGuards } from '@nestjs/common';
import { InsurerDistrictService } from './insurer-district.service';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import {
  CreateInsurerDistrictDto,
  DeleteInsurerDistrictDto,
  InsurerDistrictListDto,
  UpdateInsurerDistrictDto,
} from './dto/insurer-district.dto';
import { InsurerDistrictValue } from './interface/insurer-district.interface';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@Controller('reference')
 @ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class InsurerDistrictController {
  constructor(private readonly insurerDistrictService: InsurerDistrictService) {}

  @Post('insurer/district')
  @ApiOperation({ summary: 'Create an insurer district' })
  @ApiResponse({
    status: 201,
    description: 'Insurer District created successfully',
    type: BaseResponse<InsurerDistrictValue>,
  })
  async createInsurerDistrict(
    @Body() dto: CreateInsurerDistrictDto,
    @Req() req: ExpressRequest,
    
  ): Promise<BaseResponse<InsurerDistrictValue>> {
    const meta = extractMeta(req);
    const district = await this.insurerDistrictService.createDistrict(dto,meta);
    return ResponseFactory.created(district, 'Insurer District created successfully');
  }

  @Get('insurer/district')
  @ApiOperation({ summary: 'List insurer districts with pagination' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Districts retrieved successfully',
    type: BaseResponse<{
      items: InsurerDistrictValue[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>,
  })
  async listInsurerDistrict(@Query() query: InsurerDistrictListDto): Promise<BaseResponse<any>> {
    const {
      page,
      limit,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      searchTerm,
      dropdown = false,
      iStateId,
    } = query;

    const { items, total, currentPage, totalPages, limit: usedLimit } =
      await this.insurerDistrictService.listDistrict(
        {
          page: Number(page),
          limit: Number(limit),
          iStateId : iStateId,
        },
        sortBy,
        sortOrder,
        searchTerm,
        dropdown,
      );

    return ResponseFactory.success(
      {
        items,
        total,
        page: currentPage,
        limit: usedLimit ?? limit,
        totalPages,
      },
      'Insurer District retrieved successfully',
    );
  }

  @Get('insurer/district/:id')
  @ApiOperation({ summary: 'Get an insurer district by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer District retrieved successfully',
    type: BaseResponse<InsurerDistrictValue>,
  })
  async getInsurerDistrict(
    @Param('id') id: string,
     @Req() req: ExpressRequest

  ): Promise<BaseResponse<InsurerDistrictValue>> {
      const meta = extractMeta(req);
    const district = await this.insurerDistrictService.getDistrict(id,meta);
    return ResponseFactory.success(district, 'Insurer District retrieved successfully');
  }

  @Put('insurer/district/:id')
  @ApiOperation({ summary: 'Update an insurer district by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer District updated successfully',
    type: BaseResponse<InsurerDistrictValue>,
  })
  async updateInsurerDistrict(
    @Param('id') id: string,
    @Body() dto: UpdateInsurerDistrictDto,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<InsurerDistrictValue>> {
    const meta = extractMeta(req);
    const updated = await this.insurerDistrictService.updateDistrict({ ...dto, id },meta);
    return ResponseFactory.success(updated, 'Insurer District updated successfully');
  }

  @Post('insurer/district-delete')
  @ApiOperation({ summary: 'Delete insurer districts' })
  @ApiResponse({
    status: 200,
    description: 'Insurer District deleted successfully',
    type: BaseResponse<null>,
  })
  async deleteInsurerDistrict(
    @Body() dto: DeleteInsurerDistrictDto,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<null>> {
     const meta = extractMeta(req);
    await this.insurerDistrictService.deleteDistrict(dto,meta);
    return ResponseFactory.success(null, 'Deleted successfully');
  }
}
