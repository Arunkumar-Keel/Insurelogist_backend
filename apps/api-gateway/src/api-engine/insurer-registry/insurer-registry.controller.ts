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
    
    return ResponseFactory.created(data, 'Insurer registry created successfully');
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
    return ResponseFactory.success(data, 'Insurer registry retrieved successfully');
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
    return ResponseFactory.success(data, 'Insurer registry updated successfully');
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
    const { items, total, currentPage, totalPages } =
      await this.insurerRegistryService.listInsurerRegistries({
        page,
        limit,
        ...filters,
      });
console.log('itemsitems', items);

    return ResponseFactory.success(
      { items, total, page: currentPage, limit, totalPages },
      'Insurer registries retrieved successfully',
    );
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
    return ResponseFactory.success(result, 'Insurer registries deleted successfully');
  }
}
