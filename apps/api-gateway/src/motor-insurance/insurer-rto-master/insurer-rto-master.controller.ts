import { Controller, Get, Post, Body, Param, Delete, Put, Query } from '@nestjs/common';
import { InsurerRtoMasterService } from './insurer-rto-master.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { RtoMaster } from './interface/insurer-rto-master.interface';
import { CreateInsurerRtoDto, PaginationDto, UpdateInsurerRtoDto } from './dto/insurer-rto-master.dto';

@Controller('insurer-rto-master')
export class InsurerRtoMasterController {
  constructor(private readonly insurerRtoMasterService: InsurerRtoMasterService) {}

  //  Create Insurer RTO
  @Post()
  @ApiOperation({ summary: 'Create an insurer RTO' })
  @ApiResponse({
    status: 201,
    description: 'Insurer RTO created successfully',
    type: BaseResponse<RtoMaster>,
  })
  async createInsurerRto(
    @Body() dto: CreateInsurerRtoDto,
  ): Promise<BaseResponse<RtoMaster>> {
    const rto = await this.insurerRtoMasterService.createRto(dto);
    return ResponseFactory.created(rto, 'Insurer RTO created successfully');
  }

  // List all Insurer RTOs (with pagination)
  @Get()
  @ApiOperation({ summary: 'List insurer RTOs with pagination' })
  @ApiResponse({
    status: 200,
    description: 'Insurer RTOs retrieved successfully',
    type: BaseResponse<{ items: RtoMaster[]; total: number; page: number; limit: number; totalPages: number }>,
  })
  async listInsurerRto(@Query() query: PaginationDto): Promise<BaseResponse<any>> {
    const { page = 1, limit = 10 } = query;
    const { items, total, currentPage, totalPages } =
      await this.insurerRtoMasterService.listRto({ page, limit });

    return ResponseFactory.success(
      { items, total, page: currentPage, limit, totalPages },
      'Insurer RTOs retrieved successfully',
    );
  }

  //  Get Insurer RTO by ID
  @Get(':id')
  @ApiOperation({ summary: 'Get an insurer RTO by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer RTO retrieved successfully',
    type: BaseResponse<RtoMaster>,
  })
  async getInsurerRto(@Param('id') id: string): Promise<BaseResponse<RtoMaster>> {
    const rto = await this.insurerRtoMasterService.getRto(id);
    return ResponseFactory.success(rto, 'Insurer RTO retrieved successfully');
  }

  //  Update Insurer RTO
  @Put(':id')
  @ApiOperation({ summary: 'Update an insurer RTO by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer RTO updated successfully',
    type: BaseResponse<RtoMaster>,
  })
  async updateInsurerRto(
    @Param('id') id: string,
    @Body() dto: UpdateInsurerRtoDto,
  ): Promise<BaseResponse<RtoMaster>> {
    const updated = await this.insurerRtoMasterService.updateRto({ ...dto, id });
    return ResponseFactory.success(updated, 'Insurer RTO updated successfully');
  }

  //  Delete Insurer RTO
  @Delete(':id')
  @ApiOperation({ summary: 'Delete an insurer RTO by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer RTO deleted successfully',
    type: BaseResponse<null>,
  })
  async deleteInsurerRto(@Param('id') id: string): Promise<BaseResponse<null>> {
    await this.insurerRtoMasterService.deleteRto(id);
    return ResponseFactory.success(null, 'Insurer RTO deleted successfully');
  }
}
