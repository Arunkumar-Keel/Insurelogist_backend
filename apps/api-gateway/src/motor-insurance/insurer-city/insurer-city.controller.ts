import { Controller, Get, Post, Body, Param, Query, Put } from '@nestjs/common';
import { InsurerCityService } from './insurer-city.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger/dist';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateInsurerCityDto, DeleteCityDto, ListInsurerCityDto, UpdateInsurerCityDto } from './dto/insurer-city.dto';
import { CityValue } from './interface/insurer-city.interface';

@Controller('reference')
export class InsurerCityController {
  constructor(private readonly insurerCityService: InsurerCityService) {}

  @Post("insurer/city")
    @ApiOperation({ summary: "Create a new City" })
    @ApiResponse({
      status: 201,
      description: "City created successfully",
      type: BaseResponse<CreateInsurerCityDto>,
    })
  
  
    async createInsurerCity(
      @Body() dto: CreateInsurerCityDto
    ): Promise<BaseResponse<CityValue>> {
      const city = await this.insurerCityService.createInsurerCity(dto);
      return ResponseFactory.created(city, "city created successfully");
    }
  
  
    
    
  
    // Get CityList by ID
    @Get("insurer/city/:id")
    @ApiOperation({ summary: "Get a  city by ID" })
    @ApiResponse({
      status: 200,
      description: "Get City retrieved successfully",
      type: BaseResponse<CityValue>,
    })
    async getCity(
      @Param("id") id: string
    ): Promise<BaseResponse<CityValue>> {
      const CityValue = await this.insurerCityService.getCity(id);
      return ResponseFactory.success(CityValue, "City retrieved successfully");
    }
  
    // List City with pagination
    @Get("insurer/city")
    @ApiOperation({ summary: "City List with pagination" })
    @ApiResponse({
      status: 200,
      description: "City List retrieved successfully",
      type: BaseResponse<{ items: CityValue[]; total: number }>,
    })
  
    async listCity
     (@Query() query: ListInsurerCityDto): Promise<BaseResponse<any>> {
    const { 
    page, 
    limit, 
    searchTerm, 
    sortBy, 
    sortOrder, 
    dropdown , 
    active, 
    countryId,
    stateId, 
    districtId 
  } = query;

  // Call the service with proper parameters
  const { items, total, currentPage, totalPages, limit: usedLimit } =
    await this.insurerCityService.listCity(
      {
        page: Number(page),
        limit: Number(limit),
        searchTerm,
        active,
        countryId,
        stateId,
        districtId,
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
      limit: usedLimit, 
      totalPages,
    },
           "City list retrieved successfully"
         );
       }
       
  
    
  
    // Update City
    @Put("insurer/city/:id")
    @ApiOperation({ summary: "Update a City by ID" })
    @ApiResponse({
      status: 200,
      description: "City updated successfully",
      type: BaseResponse<CityValue>,
    })
    async updateCity(
      @Param("id") id: string,
      @Body() dto: UpdateInsurerCityDto
    ): Promise<BaseResponse<CityValue>> {
      const updated = await this.insurerCityService.updateCity({ ...dto, id });
      return ResponseFactory.success(updated, "City updated successfully");
    }
  
    // Delete City
    @Post("insurer/city-delete")
    @ApiOperation({ summary: "Delete a City by ID" })
    @ApiResponse({
      status: 200,
      description: "City deleted successfully",
      type: BaseResponse<null>,
    })
    async deleteCity(
     @Body() dto: DeleteCityDto
    ): Promise<BaseResponse<null>> {
      await this.insurerCityService.deleteCity(dto);
      return ResponseFactory.success(null, "City deleted successfully");
    }
  
  }