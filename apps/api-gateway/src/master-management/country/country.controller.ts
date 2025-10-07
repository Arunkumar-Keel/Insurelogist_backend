import { Controller, Get, Post, Body, Param, Delete, Put, Query } from '@nestjs/common';
import { CountryService } from './country.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateGeneralCountryDto, ListGeneralCountryDto, UpdateGeneralCountryDto ,SearchGeneralCountryDto} from '../../master-management/country/dto/country.dto';
import { CountryValue } from '../../master-management/country/interfaces/general-country.interface';

@Controller("reference")
export class CountryController {
  constructor(private readonly countryService: CountryService) {}

  @Post("general/country")
   @ApiOperation({ summary: "Create a new Country" })
   @ApiResponse({
     status: 201,
     description: "Country created successfully",
     type: BaseResponse<CreateGeneralCountryDto>,
   })
   async createGeneralCountry(
     @Body() dto: CreateGeneralCountryDto
   ): Promise<BaseResponse<CountryValue>> {
     const country = await this.countryService.createGeneralCountry(dto);
     return ResponseFactory.created(country, "country created successfully");
   }
 
 
   // List all Country (without pagination)
   @Get("general/country")
   @ApiOperation({ summary: "List all  Countries" })
   @ApiResponse({
     status: 200,
     description: "Country List Retrieved Successfully",
     type: BaseResponse<CountryValue[]>,
   })
   async listCountryAll(): Promise<BaseResponse<CountryValue[]>> {
     const list = await this.countryService.listCountryAll();
     return ResponseFactory.success(list, "country list retrieved successfully");
   }
 
   // Get CountryList by ID
   @Get("general/country/:id")
   @ApiOperation({ summary: "Get a  Country by ID" })
   @ApiResponse({
     status: 200,
     description: "Get Country retrieved successfully",
     type: BaseResponse<CountryValue>,
   })
   async getCountry(
     @Param("id") id: string
   ): Promise<BaseResponse<CountryValue>> {
     const country = await this.countryService.getCountry(id);
     return ResponseFactory.success(country, "Country retrieved successfully");
   }
 
   // List Country with pagination
   @Get("general/country")
   @ApiOperation({ summary: "Country List with pagination" })
   @ApiResponse({
     status: 200,
     description: "Country List retrieved successfully",
     type: BaseResponse<{ items: CountryValue[]; total: number }>,
   })
 
   async listCountry(@Query() query: ListGeneralCountryDto): Promise<BaseResponse<any>> {
   const { page = 1, limit = 10 } = query;
       const { items, total, currentPage, totalPages } = await this.countryService.listCountry({ page, limit });
   
       return ResponseFactory.success(
         { items, total, page: currentPage, limit, totalPages },
         "Country list retrieved successfully"
       );
   }
 
   // Update Country
   @Put("general/country/:id")
   @ApiOperation({ summary: "Update a Country by ID" })
   @ApiResponse({
     status: 200,
     description: "Country updated successfully",
     type: BaseResponse<CountryValue>,
   })
   async updateCountry(
     @Param("id") id: string,
     @Body() dto: UpdateGeneralCountryDto
   ): Promise<BaseResponse<CountryValue>> {
     const updated = await this.countryService.updateCountry({ ...dto, id });
     return ResponseFactory.success(updated, "Country updated successfully");
   }
 
   // Delete Country
   @Delete("general/country/:id")
   @ApiOperation({ summary: "Delete a Country by ID" })
   @ApiResponse({
     status: 200,
     description: "Country deleted successfully",
     type: BaseResponse<null>,
   })
   async deleteCountry(
     @Param("id") id: string
   ): Promise<BaseResponse<null>> {
     await this.countryService.deleteCountry(id);
     return ResponseFactory.success(null, "Country deleted successfully");
   }
   // Country Search
   @Post("general/country-search")
   @ApiOperation({ summary: "Create a country Search" })
   @ApiResponse({
     status: 201,
     description: "country retrieved successfully",
     type: BaseResponse<CountryValue>,
   })
   async countrySearch(
     @Body() searchDto: SearchGeneralCountryDto,
   ): Promise<BaseResponse<{ items: SearchGeneralCountryDto[]; total: number }>> {
 
     const result = await this.countryService.countrySearch(searchDto);
     return ResponseFactory.success(result, 'Search results retrieved successfully');
   }
 
}
