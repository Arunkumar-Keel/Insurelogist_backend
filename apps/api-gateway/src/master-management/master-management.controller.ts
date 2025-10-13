import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseInterceptors, UploadedFile } from '@nestjs/common';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { ApiBody, ApiConsumes, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { PaginationDto } from './dtos/pagination.dto';
import { CreateInsurerDto, InsurerMasterList, UpdateInsurerDto } from './dtos/insurer-master.dto';
import { insurerMaster } from './interfaces/insurer-master.interface';
import { LocalProvider } from '@app/shared/uploads/file-upload/providers/local.provider';
import { FileUploadEngine } from '@app/shared/uploads/file-upload/file-upload.engine';
import { RpcException } from '@nestjs/microservices';
import { MasterManagementService } from './master-management.service';

@ApiTags("Master Management")
@Controller("reference")
export class MasterManagementController {
  constructor(private readonly vehicleService: MasterManagementService) {}


  // ------------------- Insurer Master -------------------
  @Post("motor/insurer_master")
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

  @Get("motor/insurer_master/:id")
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

  @Put("motor/insurer_master/:id")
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

  @Get("motor/insurer_list")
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
    const { page = 1, limit = 10 , ...filters } = query;
    const { items, total, currentPage, totalPages } =
      await this.vehicleService.listInsurerMaster({ page, limit  , ...filters});

    return ResponseFactory.success(
      { items, total, page: currentPage, limit, totalPages },
      "insurer master data retrieved successfully"
    );
  }

  @Delete("motor/insurer_master/:id")
  @ApiOperation({ summary: "Delete a insurer master by ID" })
  @ApiTags('General Insurer')
  @ApiResponse({
    status: 200,
    description: "insurer master deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteInsurerMaster(
    @Param("id") id: string
  ): Promise<BaseResponse<null>> {
    await this.vehicleService.deleteInsurerMaster(id);
    return ResponseFactory.success(null, "insurer master deleted successfully");
  }

 @Post('/motor/master/bulkUpload/:entity')
@ApiOperation({ summary: "Bulk data upload" })
@ApiTags('Bulk Upload Master Management')
@ApiConsumes('multipart/form-data')
@UseInterceptors(FileInterceptor('file'))
async uploadFile(
  @Param('entity') entity: string,
  @UploadedFile() file: Express.Multer.File,
): Promise<BaseResponse<any>> {
  if (!file) throw new RpcException('No file uploaded');

  try {
    const result = await this.vehicleService.bulkUpload(entity, file);
    return ResponseFactory.success(result, `${entity} bulk upload processed successfully`);
  } catch (error: any) {
    console.error('BulkUpload error:', error);

    // Unified response
    const details = error.details || (error.errors ? error.errors : []);
    return ResponseFactory.error(
      `Bulk upload failed for ${entity}: ${error.message}`,
      details,
      400
    );
  }
}

}