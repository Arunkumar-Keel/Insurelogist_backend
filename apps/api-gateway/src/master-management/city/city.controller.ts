import { Controller, Get, Post, Body, Param, Put, Query, Req, UseGuards } from '@nestjs/common';
import { CityService } from './city.service';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateGeneralCityDto, DeleteCityDto, ListGeneralCityDto, SearchGeneralCityDto, UpdateGeneralCityDto } from './dto/city.dto';
import { CityValue } from './interface/general-city.interface';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';


@Controller("reference")

export class CityController {
  constructor(private readonly cityService: CityService) { }
  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post("general/create")
  @ApiOperation({ summary: "Create a new City" })
  @ApiResponse({
    status: 201,
    description: "City created successfully",
    type: BaseResponse<CreateGeneralCityDto>,
  })


  async createGeneralCity(
    @Body() dto: CreateGeneralCityDto,
    @Req() req: ExpressRequest,

  ): Promise<BaseResponse<CityValue>> {
    const meta = extractMeta(req);
    const city = await this.cityService.createGeneralCity(dto, meta);
    return ResponseFactory.created(city, "city created successfully");
  }



 
  // Get CityList by ID
  @Get("general/city/:id")
  @ApiOperation({ summary: "Get a  city by ID" })
  @ApiResponse({
    status: 200,
    description: "Get City retrieved successfully",
    type: BaseResponse<CityValue>,
  })
  async getCity(
    @Param("id") id: string,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<CityValue>> {
    const meta = extractMeta(req);
    const CityValue = await this.cityService.getCity(id, meta);
    return ResponseFactory.success(CityValue, "City retrieved successfully");
  }

  // List City with pagination
  @Get("general/city")
  @ApiOperation({ summary: "City List with pagination" })
  @ApiResponse({
    status: 200,
    description: "City List retrieved successfully",
    type: BaseResponse<{ items: CityValue[]; total: number }>,
  })
  async listCity(@Query() query: ListGeneralCityDto): Promise<BaseResponse<any>> {
    const {
      page,
      limit,
      searchTerm,
      sortBy,
      sortOrder,
      dropdown,
      isActive,
      countryId,
      stateId,
      districtId
    } = query;

    const { items, total, currentPage, totalPages, limit: usedLimit } =
      await this.cityService.listCity(
        {
          page: Number(page),
          limit: Number(limit),
          searchTerm,
          isActive,
          countryId,
          stateId,
          districtId,
        },
        sortBy,
        sortOrder,
        searchTerm,
        dropdown
      );

    // Return standardized response
    return ResponseFactory.success(
      {
        items,
        total,
        page: currentPage,
        limit: usedLimit,
        totalPages,
      },
      "City list retrieved successfully"
    );
  }


  // Update City
  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Put("general/city/:id")
  @ApiOperation({ summary: "Update a City by ID" })
  @ApiResponse({
    status: 200,
    description: "City updated successfully",
    type: BaseResponse<CityValue>,
  })
  async updateCity(
    @Param("id") id: string,
    @Body() dto: UpdateGeneralCityDto,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<CityValue>> {
    const meta = extractMeta(req);
    const updated = await this.cityService.updateCity({ ...dto, id }, meta);
    return ResponseFactory.success(updated, "City updated successfully");
  }

  // Delete City
  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post("general/city-delete")
  @ApiOperation({ summary: "Delete a City by ID" })
  @ApiResponse({
    status: 200,
    description: "City deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteCity(
    @Body() dto: DeleteCityDto,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.cityService.deleteCity(dto, meta);
    return ResponseFactory.success(null, "City deleted successfully");
  }

  @Post("general/city-search")
  @ApiOperation({ summary: "Create a city Search" })
  @ApiResponse({
    status: 201,
    description: "city retrieved successfully",
    type: BaseResponse<CityValue>,
  })
  async citySearch(
    @Body() searchDto: SearchGeneralCityDto,
  ): Promise<BaseResponse<{ items: SearchGeneralCityDto[]; total: number }>> {

    const result = await this.cityService.citySearch(searchDto);
    return ResponseFactory.success(result, 'Search results retrieved successfully');
  }

}
