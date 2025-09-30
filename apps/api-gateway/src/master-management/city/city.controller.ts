import { Controller, Get, Post, Body, Param, Delete, Put } from '@nestjs/common';
import { CityService } from './city.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateGeneralCityDto, ListGeneralCityDto, SearchGeneralCityDto,UpdateGeneralCityDto } from './dto/city.dto';
import { CityValue } from './interface/general-city.interface';


@Controller("reference")
export class CityController {
  constructor(private readonly cityService: CityService) {}

 @Post("motor/general-city-create")
  @ApiOperation({ summary: "Create a new City" })
  @ApiResponse({
    status: 201,
    description: "Pincode created successfully",
    type: BaseResponse<CreateGeneralCityDto>,
  })


  async createGeneralCity(
    @Body() dto: CreateGeneralCityDto
  ): Promise<BaseResponse<CityValue>> {
    const city = await this.cityService.createGeneralCity(dto);
    return ResponseFactory.created(city, "city created successfully");
  }


  // List all Pincode (without pagination)
  @Get("motor/city-list-all")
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
  @Get("motor/city/:id")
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
  @Post("motor/city-list")
  @ApiOperation({ summary: "City List with pagination" })
  @ApiResponse({
    status: 200,
    description: "City List retrieved successfully",
    type: BaseResponse<{ items: CityValue[]; total: number }>,
  })

  async listCity(
    @Body() dto: ListGeneralCityDto
  ): Promise<BaseResponse<{ items: CityValue[]; total: number }>> {
    const cityList = await this.cityService.listCity(dto);

    const result = {
      items: cityList,
      total: cityList.length,
    };

    return ResponseFactory.success(result, "City list retrieved successfully");
  }

  // Update City
  @Put("motor/city-update/:id")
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
  @Delete("motor/delete-city/:id")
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

  @Post("motor/city-search")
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
