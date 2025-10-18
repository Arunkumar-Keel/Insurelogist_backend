import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseInterceptors, UploadedFile } from '@nestjs/common';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { ApiBody, ApiConsumes, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { insurerMaster } from '../interfaces/insurer-master.interface';
import { CreateInsurerDto, DeleteInsurerDto, InsurerMasterList, UpdateInsurerDto } from '../dtos/insurer-master.dto';
import { InsurerMasterService } from './general-insurer.service';


@ApiTags("General insurer master")
@Controller("reference")
export class insurerMastserController {
  constructor(private readonly vehicleService: InsurerMasterService) {}


  // ------------------- Insurer Master -------------------
  @Post("general/insurer-master")
  @ApiOperation({ summary: "Create a new Insurer master" })
  @ApiTags('General Insurer')
  @ApiResponse({
    status: 201,
    description: "Insurer master created successfully",
    type: BaseResponse<insurerMaster>,
  })
  async createInsurerMaster(
    @Body() dto: CreateInsurerDto
  ): Promise<BaseResponse<insurerMaster>> {
    const insurerMaster = await this.vehicleService.createInsurerMaster(dto);
    return ResponseFactory.created(
      insurerMaster,
      "Insurer master created successfully"
    );
  }

  @Get("general/insurer-master/:id")
  @ApiOperation({ summary: "Get a insurer master by ID" })
  @ApiTags('General Insurer')
  @ApiResponse({
    status: 200,
    description: "Insurer master retrieved successfully",
    type: BaseResponse<insurerMaster>,
  })
  async getInsurerMaster(
    @Param("id") id: string
  ): Promise<BaseResponse<insurerMaster>> {

    const insurerMaster = await this.vehicleService.getInsurerMaster(id);
    return ResponseFactory.success(
      insurerMaster,
      "insurer master retrieved successfully"
    );
  }

  @Put("general/insurer-master/:id")
  @ApiOperation({ summary: "Update a insurer master by ID" })
  @ApiTags('General Insurer')
  @ApiResponse({
    status: 200,
    description: "Insurer master updated successfully",
    type: BaseResponse<insurerMaster>,
  })
  async updateInsurerMaster(
    @Param("id") id: string,
    @Body() dto: UpdateInsurerDto
  ): Promise<BaseResponse<insurerMaster>> {
    const updatedInsurerMaster = await this.vehicleService.updateInsurerMaster({
      ...dto,
      id,
    });
    return ResponseFactory.success(
      updatedInsurerMaster,
      "insurer master updated successfully"
    );
  }

  @Get("general/insurer-master")
  @ApiOperation({ summary: "List all insurer master data with pagination" })
  @ApiTags('General Insurer')
  @ApiResponse({
    status: 200,
    description: "insurer master data retrieved successfully",
    type: BaseResponse,
  })
  async listInsurerMaster(
    @Query() query: InsurerMasterList
  ): Promise<BaseResponse<any>> {
    const { page =0 , limit = 0 , ...filters } = query;
    const { items, total, currentPage, totalPages } =
      await this.vehicleService.listInsurerMaster({ page, limit  , ...filters});

    return ResponseFactory.success(
      { items, total, page: currentPage, limit, totalPages },
      "insurer master data retrieved successfully"
    );
  }

  @Post("general/insurer-master-delete")
  @ApiOperation({ summary: "Delete a insurer master by ID" })
  @ApiTags('General Insurer')
  @ApiResponse({
    status: 200,
    description: "insurer master deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteInsurerMaster(
  @Body() dto:DeleteInsurerDto
  ): Promise<BaseResponse<null>> {
    await this.vehicleService.deleteInsurerMaster(dto);
    return ResponseFactory.success(null, "insurer master deleted successfully");
  }
}