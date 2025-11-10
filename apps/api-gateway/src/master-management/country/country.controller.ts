import { Controller, Get, Post, Body, Param, Put, Query, Req } from '@nestjs/common';
import { CountryService } from './country.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateGeneralCountryDto, UpdateGeneralCountryDto, SearchGeneralCountryDto } from '../../master-management/country/dto/country.dto';
import { CountryValue } from '../../master-management/country/interfaces/general-country.interface';
import { DeleteDto, PaginationDto } from '@app/shared/dtos/pagination.dto';
import { ResponseMessages } from '@app/shared/utils/response-messages';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
@Controller("reference")
export class CountryController {
  constructor(private readonly countryService: CountryService) { }

  @Post("general/country")
  @ApiOperation({ summary: "Create a new Country" })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.GENERAL_COUNTRY.CREATE_SUCCESS,
    type: BaseResponse<CreateGeneralCountryDto>,
  })
  async createGeneralCountry(
    @Body() dto: CreateGeneralCountryDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<CountryValue>> {
    const meta = extractMeta(req);
    const country = await this.countryService.createGeneralCountry(dto, meta);

    return ResponseFactory.created(
      country,
      ResponseMessages.GENERAL_COUNTRY.CREATE_SUCCESS,
    );
  }







  // Get CountryList by ID
  @Get("general/country/:id")
  @ApiOperation({ summary: "Get a  Country by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERAL_COUNTRY.FETCH_SUCCESS,
    type: BaseResponse<CountryValue>,
  })
  async getCountry(
    @Param("id") id: string,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<CountryValue>> {
    const meta = extractMeta(req);
    const country = await this.countryService.getCountry(id, meta);
    return ResponseFactory.success(country, ResponseMessages.GENERAL_COUNTRY.FETCH_SUCCESS);
  }





  @Get("general/country")
  @ApiOperation({ summary: "Country List with pagination" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERAL_COUNTRY.FETCH_SUCCESS,
    type: BaseResponse,
  })
  async listCountry(@Query() query: PaginationDto): Promise<BaseResponse<any>> {
    const {
      page,
      limit,
      sortBy = "createdAt",
      sortOrder = "desc",
      searchTerm,
      dropdown = false,
      isActive,
    } = query;


    const filters: Record<string, any> = {
      isActive,
    };

    const { items, total, currentPage, totalPages, limit: usedLimit } =
      await this.countryService.listCountry(
        {
          page: Number(page),
          limit: Number(limit),
          ...filters,
          searchTerm,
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
      ResponseMessages.GENERAL_COUNTRY.FETCH_SUCCESS
    );
  }





  // Update Country
  @Put("general/country/:id")
  @ApiOperation({ summary: "Update a Country by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERAL_COUNTRY.UPDATE_SUCCESS,
    type: BaseResponse<CountryValue>,
  })
  async updateCountry(
    @Param("id") id: string,
    @Body() dto: UpdateGeneralCountryDto,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<CountryValue>> {
    const meta = extractMeta(req);

    const updated = await this.countryService.updateCountry({ ...dto, id, meta });
    return ResponseFactory.success(updated, ResponseMessages.GENERAL_COUNTRY.UPDATE_SUCCESS,);
  }

  // Delete Multiple Countries
  @Post("general/country-delete")
  @ApiOperation({ summary: "Delete multiple Countries by IDs" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.GENERAL_COUNTRY.DELETE_SUCCESS,
    type: BaseResponse<null>,
  })
  async deleteCountry(
    @Body() dto: DeleteDto,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);

    await this.countryService.deleteCountry(dto, meta);
    return ResponseFactory.success(null, ResponseMessages.GENERAL_COUNTRY.DELETE_SUCCESS,);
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
