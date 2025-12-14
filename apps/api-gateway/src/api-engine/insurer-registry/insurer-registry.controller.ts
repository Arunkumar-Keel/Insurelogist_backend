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
    
    
    const data = await this.insurerRegistryService.createInsurerRegistry(dto);
    
    const response = ResponseFactory.created(data, 'Insurer registry created successfully');
    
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
  
    
    const data = await this.insurerRegistryService.getInsurerRegistry(id);
   
    const response = ResponseFactory.success(data, 'Insurer registry retrieved successfully');
    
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
    
    
    const data = await this.insurerRegistryService.updateInsurerRegistry({
      ...dto,
      id,
    });
    
   
    const response = ResponseFactory.success(data, 'Insurer registry updated successfully');
    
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
    
    
    const result = await this.insurerRegistryService.deleteInsurerRegistries(dto);
  
    const response = ResponseFactory.success(result, 'Insurer registries deleted successfully');
    
    return response;
  }
}