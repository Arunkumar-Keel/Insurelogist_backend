import { Controller, Get, Post, Put, Body, Param, Delete } from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { InsurerCountryService } from './insurer-country.service';
import { InsurerCountryValue } from './interface/insurer-country.interface';
import { CreateInsurerCountryDto, ListInsurerCountryDto, UpdateInsurerCountryDto } from './dto/insurer-country.dto';

@Controller('insurer-country')
export class InsurerCountryController {
  constructor(private readonly insurerCountryService: InsurerCountryService) {}

  // Create Insurer Country
  @Post("insurer/country-create")
  @ApiOperation({ summary: 'Create an insurer country' })
  @ApiResponse({
    status: 201,
    description: 'Insurer Country created successfully',
    type: BaseResponse<InsurerCountryValue>,
  })
  async CreateInsurerCountry(
    @Body() dto: CreateInsurerCountryDto,
  ): Promise<BaseResponse<InsurerCountryValue>> {
    const country = await this.insurerCountryService.CreateInsurerCountry(dto);
    return ResponseFactory.created(country, 'Insurer Country created successfully');
  }

  // List all Insurer Countries (without pagination)
   @Get("insurer/country-list-all")
  @ApiOperation({ summary: 'List all insurer countries' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Countries retrieved successfully',
    type: BaseResponse<InsurerCountryValue[]>,
  })
  async ListInsurerCountryAll(): Promise<BaseResponse<InsurerCountryValue[]>> {
    const list = await this.insurerCountryService.ListInsurerCountryAll();
    return ResponseFactory.success(list, 'Insurer Countries retrieved successfully');
  }

  // Get Insurer Country by ID
  @Get('insurer/country/:id')
  @ApiOperation({ summary: 'Get an insurer country by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Country retrieved successfully',
    type: BaseResponse<InsurerCountryValue>,
  })
  async GetInsurerCountry(
    @Param('id') id: string,
  ): Promise<BaseResponse<InsurerCountryValue>> {
    const country = await this.insurerCountryService.GetInsurerCountry(id);
    return ResponseFactory.success(country, 'Insurer Country retrieved successfully');
  }

  // List with pagination
  @Post('insurer/country-ist')
  @ApiOperation({ summary: 'List insurer countries with pagination' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Countries retrieved successfully',
    type: BaseResponse<{ items: InsurerCountryValue[]; total: number }>,
  })
  async listInsurerCountry(
    @Body() dto: ListInsurerCountryDto,
  ): Promise<BaseResponse<{ items: InsurerCountryValue[]; total: number }>> {
    const { page, limit } = dto;
    const result = await this.insurerCountryService.listInsurerCountry(page, limit);
    return ResponseFactory.success(result, 'Insurer Countries retrieved successfully');
  }

  // Update Insurer Country
  @Put('insurer/country-update/:id')
  @ApiOperation({ summary: 'Update an insurer country by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Country updated successfully',
    type: BaseResponse<InsurerCountryValue>,
  })
  async updateInsurerCountry(
    @Param('id') id: string,
    @Body() dto: UpdateInsurerCountryDto,
  ): Promise<BaseResponse<InsurerCountryValue>> {
    const updated = await this.insurerCountryService.updateInsurerCountry({ ...dto, id });
    return ResponseFactory.success(updated, 'Insurer Country updated successfully');
  }

  // Delete Insurer Country
  @Delete('insurer/country-delete/:id')
  @ApiOperation({ summary: 'Delete an insurer country by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Country deleted successfully',
    type: BaseResponse<null>,
  })
  async deleteInsurerCountry(
    @Param('id') id: string,
  ): Promise<BaseResponse<null>> {
    await this.insurerCountryService.deleteInsurerCountry(id);
    return ResponseFactory.success(null, 'Insurer Country deleted successfully');
  }
}
