import { Controller, Get, Post, Body, Param, Query, Put, Req, UseGuards } from '@nestjs/common';
import { InsurerCityService } from './insurer-city.service';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { BaseResponse, ResponseFactory } from '@app/shared';
import {
  CreateInsurerCityDto,
  DeleteCityDto,
  ListInsurerCityDto,
  UpdateInsurerCityDto,
} from './dto/insurer-city.dto';
import { CityValue } from './interface/insurer-city.interface';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@Controller('reference')
 @ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class InsurerCityController {
  constructor(private readonly insurerCityService: InsurerCityService) {}

  @Post('insurer/city')
  @ApiOperation({ summary: 'Create a new City' })
  @ApiResponse({
    status: 201,
    description: 'City created successfully',
    type: BaseResponse<CreateInsurerCityDto>,
  })
  async createInsurerCity(
    @Body() dto: CreateInsurerCityDto,
    @Req() req: ExpressRequest,
    
  ): Promise<BaseResponse<CityValue>> {
        const meta = extractMeta(req);
    const city = await this.insurerCityService.createInsurerCity(dto,meta);
    return ResponseFactory.created(city, 'City created successfully');
  }

  @Get('insurer/city/:id')
  @ApiOperation({ summary: 'Get a City by ID' })
  @ApiResponse({
    status: 200,
    description: 'City retrieved successfully',
    type: BaseResponse<CityValue>,
  })
  async getCity(@Param('id') id: string,     @Req() req: ExpressRequest
): Promise<BaseResponse<CityValue>> {
      const meta = extractMeta(req);

    const city = await this.insurerCityService.getCity(id,meta);
    return ResponseFactory.success(city, 'City retrieved successfully');
  }

  @Get('insurer/city')
  @ApiOperation({ summary: 'List Cities with pagination and filters' })
  @ApiResponse({
    status: 200,
    description: 'City list retrieved successfully',
    type: BaseResponse<{ items: CityValue[]; total: number }>,
  })
  async listCity(
    @Query() query: ListInsurerCityDto,
  ): Promise<BaseResponse<any>> {
    const {
      page,
      limit,
      searchTerm,
      sortBy,
      sortOrder,
      dropdown,
      isActive,
      gInsurerId,
      iDistrictId
    } = query;
    const { items, total, currentPage, totalPages, limit: usedLimit } =
      await this.insurerCityService.listCity(
        {
          page: Number(page),
          limit: Number(limit),
          searchTerm,
          isActive,
          gInsurerId,
          iDistrictId,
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
        limit: usedLimit,
        totalPages,
      },
      'City list retrieved successfully',
    );
  }

  // ✅ Update City
  @Put('insurer/city/:id')
  @ApiOperation({ summary: 'Update a City by ID' })
  @ApiResponse({
    status: 200,
    description: 'City updated successfully',
    type: BaseResponse<CityValue>,
  })
  async updateCity(
    @Param('id') id: string,
    @Body() dto: UpdateInsurerCityDto,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<CityValue>> {
        const meta = extractMeta(req);

    const updated = await this.insurerCityService.updateCity({ ...dto, id },meta);
    return ResponseFactory.success(updated, 'City updated successfully');
  }

  // ✅ Delete City
  @Post('insurer/city-delete')
  @ApiOperation({ summary: 'Delete Cities by IDs' })
  @ApiResponse({
    status: 200,
    description: 'City deleted successfully',
    type: BaseResponse<null>,
  })
  async deleteCity(@Body() dto: DeleteCityDto,    @Req() req: ExpressRequest
): Promise<BaseResponse<null>> {
      const meta = extractMeta(req);
    await this.insurerCityService.deleteCity(dto,meta);
    return ResponseFactory.success(null, 'City deleted successfully');
  }
}
