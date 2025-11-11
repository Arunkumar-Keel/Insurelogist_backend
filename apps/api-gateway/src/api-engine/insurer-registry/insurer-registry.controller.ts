import { Controller, Get, Post, Body, Param, Delete, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateInsurerRegistryDto, UpdateInsurerRegistryDto, ListInsurerRegistryDto, DeleteInsurerRegistryDto } from '../dtos/insurer-rigistry.dto';
import { InsurerRegistryService } from './insurer-registry.service';

@ApiTags('Insurer Registry')
@Controller('reference/api-engine')
export class InsurerRegistryController {
  constructor(private readonly insurerRegistryService: InsurerRegistryService) {}

  @Post('insurer-registry')
  @ApiOperation({ summary: 'Create a new Insurer Registry record' })
  @ApiResponse({
    status: 201,
    description: 'Insurer registry created successfully',
    type: BaseResponse<CreateInsurerRegistryDto>,
  })
  async createInsurerRegistry(
    @Body() dto: CreateInsurerRegistryDto,
  ): Promise<BaseResponse<any>> {
    console.log('=== REST Controller - CREATE ===');
    console.log('Request DTO:', JSON.stringify(dto, null, 2));
    
    const data = await this.insurerRegistryService.createInsurerRegistry(dto);
    
    console.log('Service returned data:', JSON.stringify(data, null, 2));
    console.log('Data is null/undefined?', data === null || data === undefined);
    
    const response = ResponseFactory.created(data, 'Insurer registry created successfully');
    console.log('Final response:', JSON.stringify(response, null, 2));
    
    return response;
  }

  @Get('insurer_registry/:id')
  @ApiOperation({ summary: 'Get insurer registry by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer registry retrieved successfully',
    type: BaseResponse<CreateInsurerRegistryDto>,
  })
  async getInsurerRegistry(
    @Param('id') id: string,
  ): Promise<BaseResponse<any>> {
    console.log('=== REST Controller - GET BY ID ===');
    console.log('Request ID:', id);
    
    const data = await this.insurerRegistryService.getInsurerRegistry(id);
    
    console.log('Service returned data:', JSON.stringify(data, null, 2));
    console.log('Data is null/undefined?', data === null || data === undefined);
    console.log('Data type:', typeof data);
    console.log('Data keys:', data ? Object.keys(data) : 'no keys');
    
    const response = ResponseFactory.success(data, 'Insurer registry retrieved successfully');
    console.log('Final response:', JSON.stringify(response, null, 2));
    
    return response;
  }

  @Put('insurer-registry/:id')
  @ApiOperation({ summary: 'Update insurer registry by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer registry updated successfully',
    type: BaseResponse<UpdateInsurerRegistryDto>,
  })
  async updateInsurerRegistry(
    @Param('id') id: string,
    @Body() dto: UpdateInsurerRegistryDto,
  ): Promise<BaseResponse<any>> {
    console.log('=== REST Controller - UPDATE ===');
    console.log('Request ID:', id);
    console.log('Request DTO:', JSON.stringify(dto, null, 2));
    
    const data = await this.insurerRegistryService.updateInsurerRegistry({
      ...dto,
      id,
    });
    
    console.log('Service returned data:', JSON.stringify(data, null, 2));
    console.log('Data is null/undefined?', data === null || data === undefined);
    
    const response = ResponseFactory.success(data, 'Insurer registry updated successfully');
    console.log('Final response:', JSON.stringify(response, null, 2));
    
    return response;
  }

  @Get('insurer-registry')
  @ApiOperation({ summary: 'List insurer registries with pagination and filters' })
  @ApiResponse({
    status: 200,
    description: 'Insurer registries retrieved successfully',
    type: BaseResponse,
  })
  async listInsurerRegistries(
    @Query() query: ListInsurerRegistryDto,
  ): Promise<BaseResponse<any>> {
    console.log('=== REST Controller - LIST ===');
    console.log('Query params:', JSON.stringify(query, null, 2));
    
    const { page = 1, limit = 10, ...filters } = query;
    
    const result = await this.insurerRegistryService.listInsurerRegistries({
      page,
      limit,
      ...filters,
    });
    
    
    const responseData = { 
      insurer_registries: result.insurer_registries, 
      total_count: result.total_count, 
      page: result.page, 
      limit, 
      page_size: result.page_size 
    };
    
    console.log('Response data object:', JSON.stringify(responseData, null, 2));
    
    const response = ResponseFactory.success(
      responseData,
      'Insurer registries retrieved successfully',
    );
    
    return response;
  }

  @Post('insurer-registry/delete')
  @ApiOperation({ summary: 'Delete insurer registry by IDs (soft delete)' })
  @ApiResponse({
    status: 200,
    description: 'Insurer registries deleted successfully',
    type: BaseResponse<null>,
  })
  async deleteInsurerRegistries(
    @Body() dto: DeleteInsurerRegistryDto,
  ): Promise<BaseResponse<any>> {
    console.log('=== REST Controller - DELETE ===');
    console.log('Request DTO:', JSON.stringify(dto, null, 2));
    
    const result = await this.insurerRegistryService.deleteInsurerRegistries(dto);
    
    console.log('Service returned result:', JSON.stringify(result, null, 2));
    console.log('Result is null/undefined?', result === null || result === undefined);
    
    const response = ResponseFactory.success(result, 'Insurer registries deleted successfully');
    console.log('Final response:', JSON.stringify(response, null, 2));
    
    return response;
  }
}