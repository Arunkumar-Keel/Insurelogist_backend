import { Controller, Get, Post, Body, Param, Delete, Put } from '@nestjs/common';
import { RtoService } from './rto.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { RTOValue } from './interface/general-rto.interface';
import { CreateRTODto, ListRTODto, SearchGeneralRTODto, UpdateRTODto } from './dto/rto.dto';

@Controller("reference")
export class RtoController {
  constructor(private readonly rtoService: RtoService) {}

 @Post("motor/rto-create")
  @ApiOperation({ summary: "Create a new RTO" })

  @ApiResponse({
    status: 201,
    description: "RTO created successfully",
    type: BaseResponse<RTOValue>,
  })


  async createRTO(
    @Body() dto: CreateRTODto
  ): Promise<BaseResponse<RTOValue>> {
    const rto = await this.rtoService.createRTO(dto);
    return ResponseFactory.created(rto, "RTO created successfully");
  }


  // List all RTO (without pagination)
  @Get("motor/rto-list-all")
  @ApiOperation({ summary: "List all  rto" })
  @ApiResponse({
    status: 200,
    description: "Rto List Retrieved Successfully",
    type: BaseResponse<RTOValue[]>,
  })
  async listRTOAll(): Promise<BaseResponse<RTOValue[]>> {
    const list = await this.rtoService.listRTOAll();
    return ResponseFactory.success(list, "RTO list retrieved successfully");
  }

  // Get RTO by ID
  @Get("motor/rto/:id")
  @ApiOperation({ summary: "Get a  RTO by ID" })
  @ApiResponse({
    status: 200,
    description: "Get RTO retrieved successfully",
    type: BaseResponse<RTOValue>,
  })
  async getRTO(
    @Param("id") id: string
  ): Promise<BaseResponse<RTOValue>> {
    const RTOValue = await this.rtoService.getRTO(id);
    return ResponseFactory.success(RTOValue, "RTO retrieved successfully");
  }

  // List RTO with pagination
  @Post("motor/rto-list")
  @ApiOperation({ summary: "RTO List with pagination" })
  @ApiResponse({
    status: 200,
    description: "RTO List retrieved successfully",
    type: BaseResponse<{ items: RTOValue[]; total: number }>,
  })

  async listRTO(
    @Body() dto: ListRTODto
  ): Promise<BaseResponse<{ items: RTOValue[]; total: number }>> {
    const RTOList = await this.rtoService.listRTO(dto);

    const result = {
      items: RTOList,
      total: RTOList.length,
    };

    return ResponseFactory.success(result, "RTO list retrieved successfully");
  }

  // Update RTO
  @Put("motor/rto-update/:id")
  @ApiOperation({ summary: "Update a RTO by ID" })
  @ApiResponse({
    status: 200,
    description: "RTO updated successfully",
    type: BaseResponse<RTOValue>,
  })
  async updateRTO(
    @Param("id") id: string,
    @Body() dto: UpdateRTODto
  ): Promise<BaseResponse<RTOValue>> {
    const updated = await this.rtoService.updateRTO({ ...dto, id });
    return ResponseFactory.success(updated, "RTO updated successfully");
  }

  // Delete RTO
  @Delete("motor/delete-rto/:id")
  @ApiOperation({ summary: "Delete a RTO by ID" })
  @ApiResponse({
    status: 200,
    description: "RTO deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteRTO(
    @Param("id") id: string
  ): Promise<BaseResponse<null>> {
    await this.rtoService.deleteRTO(id);
    return ResponseFactory.success(null, "RTO deleted successfully");
  }

  @Post("motor/rto-search")
  @ApiOperation({ summary: "Create a RTO Search" })
  @ApiResponse({
    status: 201,
    description: "RTO retrieved successfully",
    type: BaseResponse<RTOValue>,
  })
  async RTOSearch(
    @Body() searchDto: SearchGeneralRTODto,
  ): Promise<BaseResponse<{ items: SearchGeneralRTODto[]; total: number }>> {

    const result = await this.rtoService.RTOSearch(searchDto);
    return ResponseFactory.success(result, 'Search results retrieved successfully');
  }


}
