import { Controller, Get, Post, Body, Param, Put, Query } from '@nestjs/common';
import { CountryService } from './country.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateGeneralCountryDto, UpdateGeneralCountryDto ,SearchGeneralCountryDto, DeleteCountriesDto} from '../../master-management/country/dto/country.dto';
import { CountryValue } from '../../master-management/country/interfaces/general-country.interface';
import { PaginationDto } from '../dtos/pagination.dto';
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
@Get("general/country")
@ApiOperation({ summary: "Country List with pagination" })
@ApiResponse({
  status: 200,
  description: "Country List retrieved successfully",
  type: BaseResponse,
})
async listCountry(@Query() query: PaginationDto): Promise<BaseResponse<any>> {
  const {
    page,
    limit,
    sortBy,
    sortOrder,
    searchTerm,
    filter,
    dropdown = false,
  } = query;

  const parsedFilter: Record<string, any> | undefined = filter ? JSON.parse(filter) : undefined;

  const { items, total, currentPage, totalPages, limit: usedLimit } =
    await this.countryService.listCountry(
      {
        page: Number(page),
        limit: Number(limit),
        searchTerm,
        filter: parsedFilter,
        active: parsedFilter?.active,
        code: parsedFilter?.code,
        name: parsedFilter?.name,
        displayName: parsedFilter?.displayName,
        createdBy: parsedFilter?.createdBy,
        updatedBy: parsedFilter?.updatedBy,
        deleted: parsedFilter?.deleted,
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
 
 // Delete Multiple Countries
@Post("general/country-delete")
@ApiOperation({ summary: "Delete multiple Countries by IDs" })
@ApiResponse({
  status: 200,
  description: "Countries deleted successfully",
  type: BaseResponse<null>,
})
async deleteCountry(
     @Body() dto: DeleteCountriesDto
): Promise<BaseResponse<null>> {
  await this.countryService.deleteCountry(dto);
  return ResponseFactory.success(null, "Countries deleted successfully");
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
