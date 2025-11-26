import { Controller, Get, Post, Body, Param, Delete, Put, Query } from '@nestjs/common';
import { InsurerRtoMasterService } from './insurer-rto-master.service';
import { ApiBody, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { InsurerRtoValueInterface } from './interface/insurer-rto-master.interface';
import { CreateInsurerRtoDto, DeleteInsurerDto, IRtoPaginationFilters, UpdateInsurerRtoDto } from './dto/insurer-rto-master.dto';

@Controller('reference/insurer/insurer-rto-master')
export class InsurerRtoMasterController {
  constructor(private readonly insurerRtoMasterService: InsurerRtoMasterService) {}

  @Post()
  @ApiOperation({ summary: 'Create Insurer RTO' })
@ApiBody({
  description:
    'Provide Insurer RTO payload. Note: iRtoRegionId and iRtoZoneId must be fetched from InsurerKeyValueStore.',
  schema: {
    example: {
       gInsurerId: "uuid-insurer-id",
  mRtoId: "uuid-master-rto-id",
  code: "RTO-001",
  rtoCode: "TN01",
  rtoName: "Chennai Central",
  iRtoRegionId: "uuid-region-id",
  iRtoZoneId: "uuid-zone-id",
  iCityId: "uuid-city-id",
  isActive: true,
    },
  },
})
  @ApiResponse({
    status: 201,
    description: 'Insurer RTO created successfully',
    type: BaseResponse<InsurerRtoValueInterface>,
  })
  async createInsurerRto(
    @Body() dto: CreateInsurerRtoDto,
  ): Promise<BaseResponse<InsurerRtoValueInterface>> {
    const rto = await this.insurerRtoMasterService.createRto(dto);
    return ResponseFactory.created(rto, 'Insurer RTO created successfully');
  }

  @Get()
  @ApiOperation({ summary: 'List insurer RTOs (paginated)' })
  @ApiResponse({
    status: 200,
    description: 'List of insurer RTOs retrieved successfully',
    type: BaseResponse<{ items: InsurerRtoValueInterface[]; total: number; page: number; limit: number; totalPages: number }>,
  })
  async listInsurerRto(@Query() query: IRtoPaginationFilters): Promise<BaseResponse<any>> {
    const { page = 1, limit = 10 , ...filters} = query;
    const { items, total, currentPage, totalPages } =
      await this.insurerRtoMasterService.listRto({ page, limit , ...filters});

    return ResponseFactory.success(
      { items, total, page: currentPage, limit, totalPages },
      'Insurer RTOs retrieved successfully',
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get Insurer RTO by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer RTO retrieved successfully',
    type: BaseResponse<InsurerRtoValueInterface>,
  })
  async getInsurerRto(@Param('id') id: string): Promise<BaseResponse<InsurerRtoValueInterface>> {
    const rto = await this.insurerRtoMasterService.getRto(id);
    return ResponseFactory.success(rto, 'Insurer RTO retrieved successfully');
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update Insurer RTO by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer RTO updated successfully',
    type: BaseResponse<InsurerRtoValueInterface>,
  })
  async updateInsurerRto(
    @Param('id') id: string,
    @Body() dto: UpdateInsurerRtoDto,
  ): Promise<BaseResponse<InsurerRtoValueInterface>> {
    const updated = await this.insurerRtoMasterService.updateRto({ ...dto, id });
    return ResponseFactory.success(updated, 'Insurer RTO updated successfully');
  }

  @Post('delete')
  @ApiOperation({ summary: 'Bulk delete Insurer RTOs' })
  @ApiResponse({
    status: 200,
    description: 'Insurer RTOs deleted successfully',
    type: BaseResponse<null>,
  })
  async deleteInsurerRtos(
    @Body() dto: DeleteInsurerDto,
  ): Promise<BaseResponse<null>> {
    await this.insurerRtoMasterService.bulkDeleteRto(dto.ids);
    return ResponseFactory.success(null, 'Insurer RTOs deleted successfully');
  }
}
