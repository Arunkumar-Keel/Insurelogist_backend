import { Controller, Get, Post, Body, Param, Delete, Put, Query } from '@nestjs/common';
import { CityService } from './city.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateGeneralCityDto, ListGeneralCityDto, SearchGeneralCityDto,UpdateGeneralCityDto } from './dto/city.dto';
import { CityValue } from './interface/general-city.interface';


@Controller("reference")
export class CityController {
  constructor(private readonly cityService: CityService) {}

 @Post("general/create")
  @ApiOperation({ summary: "Create a new City" })
  @ApiResponse({
    status: 201,
    description: "City created successfully",
    type: BaseResponse<CreateGeneralCityDto>,
  })


  async createGeneralCity(
    @Body() dto: CreateGeneralCityDto
  ): Promise<BaseResponse<CityValue>> {
    const city = await this.cityService.createGeneralCity(dto);
    return ResponseFactory.created(city, "city created successfully");
  }


  // List all Pincode (without pagination)
  @Get("general/city")
  @ApiOperation({ summary: "List all  city" })
  @ApiResponse({
    status: 200,
    description: "city List Retrieved Successfully",
    type: BaseResponse<CityValue[]>,
  })
  async listCityAll(): Promise<BaseResponse<CityValue[]>> {
    const list = await this.cityService.listCityAll();
    return ResponseFactory.success(list, "City list retrieved successfully");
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
    @Param("id") id: string
  ): Promise<BaseResponse<CityValue>> {
    const CityValue = await this.cityService.getCity(id);
    return ResponseFactory.success(CityValue, "City retrieved successfully");
  }

  // List City with pagination
  @Get("general/city-list")
  @ApiOperation({ summary: "City List with pagination" })
  @ApiResponse({
    status: 200,
    description: "City List retrieved successfully",
    type: BaseResponse<{ items: CityValue[]; total: number }>,
  })

  async listCity
   (@Query() query: ListGeneralCityDto): Promise<BaseResponse<any>> {
  const { page, limit, ...filters } = query;
  const { items, total, currentPage, totalPages, limit: usedLimit } =
    await this.cityService.listCity({ 
    page: Number(page),
      limit: Number(limit),
      filters, 
  });   
       return ResponseFactory.success(
         { items, total, page: currentPage, limit, totalPages },
         "City list retrieved successfully"
       );
     }
     

  

  // Update City
  @Put("general/city/:id")
  @ApiOperation({ summary: "Update a City by ID" })
  @ApiResponse({
    status: 200,
    description: "City updated successfully",
    type: BaseResponse<CityValue>,
  })
  async updateCity(
    @Param("id") id: string,
    @Body() dto: UpdateGeneralCityDto
  ): Promise<BaseResponse<CityValue>> {
    const updated = await this.cityService.updateCity({ ...dto, id });
    return ResponseFactory.success(updated, "City updated successfully");
  }

  // Delete City
  @Delete("general/city/:id")
  @ApiOperation({ summary: "Delete a City by ID" })
  @ApiResponse({
    status: 200,
    description: "City deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteCity(
    @Param("id") id: string
  ): Promise<BaseResponse<null>> {
    await this.cityService.deleteCity(id);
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
