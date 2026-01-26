import { Controller, Get, Post, Put, Param, Body, Query, Req, UseInterceptors, UploadedFile, UseGuards } from '@nestjs/common';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { insurerMaster } from '../interfaces/insurer-master.interface';
import { CreateInsurerDto, InsurerMasterList, UpdateInsurerDto } from '../dtos/insurer-master.dto';
import { InsurerMasterService } from './general-insurer.service';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { FileInterceptor } from '@nestjs/platform-express';
import { FileUploadError } from '@app/shared/interfaces/file-upload.interface';
import { RpcException } from '@nestjs/microservices';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';


@ApiTags("General insurer master")

@Controller("reference")
export class insurerMastserController {
  constructor(private readonly vehicleService: InsurerMasterService) { }


  // ------------------- Insurer Master -------------------
  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post("general/insurer-master")
  @ApiOperation({ summary: "Create a new Insurer master" })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('logo'))
  @ApiResponse({
    status: 201,
    description: "Insurer master created successfully",
    type: BaseResponse<insurerMaster>,
  })
  async createInsurerMaster(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: CreateInsurerDto,
    @Req() req: ExpressRequest,

  ): Promise<BaseResponse<insurerMaster>> {
    const meta = extractMeta(req);
    const insurerMaster = await this.vehicleService.createInsurerMaster(dto, file, meta);
    return ResponseFactory.created(
      insurerMaster,
      "Insurer master created successfully"
    );
  }

 
  @Get("general/insurer-master/:id")
  @ApiOperation({ summary: "Get a insurer master by ID" })
  @ApiResponse({
    status: 200,
    description: "Insurer master retrieved successfully",
    type: BaseResponse<insurerMaster>,
  })
  async getInsurerMaster(
    @Param("id") id: string,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<insurerMaster>> {
    const meta = extractMeta(req);

    const insurerMaster = await this.vehicleService.getInsurerMaster(id, meta);
    return ResponseFactory.success(
      insurerMaster,
      "insurer master retrieved successfully"
    );
  }

  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Put("general/insurer-master/:id")
  @ApiOperation({ summary: "Update a insurer master by ID" })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('logo'))
  @ApiResponse({
    status: 200,
    description: "Insurer master updated successfully",
    type: BaseResponse<insurerMaster>,
  })
  async updateInsurerMaster(
    @Param("id") id: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: UpdateInsurerDto,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<insurerMaster>> {
    try {
      const meta = extractMeta(req);

      const updatedInsurerMaster = await this.vehicleService.updateInsurerMaster(
        id,
        dto,
        file,
        meta
      );

      return ResponseFactory.success(
        updatedInsurerMaster,
        "Insurer master updated successfully"
      );
    } catch (error) {
      console.error("Error updating insurer master:", error);
      if (error instanceof FileUploadError) {
        throw new RpcException({
          message: error.message,
          code: error.code,
          details: error.details,
        });
      }
      throw error;
    }
  }



  @Get("general/insurer-master")
  @ApiOperation({ summary: "List all insurer master data with pagination" })
  @ApiResponse({
    status: 200,
    description: "insurer master data retrieved successfully",
    type: BaseResponse,
  })
  async listInsurerMaster(
    @Query() query: InsurerMasterList
  ): Promise<BaseResponse<any>> {
    const { page = 0, limit = 0, ...filters } = query;
    const { items, total, currentPage, totalPages } =
      await this.vehicleService.listInsurerMaster({ page, limit, ...filters });

    return ResponseFactory.success(
      { items, total, page: currentPage, limit, totalPages },
      "insurer master data retrieved successfully"
    );
  }

  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post("general/insurer-master-delete")
  @ApiOperation({ summary: "Delete a insurer master by ID" })
  @ApiResponse({
    status: 200,
    description: "insurer master deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteInsurerMaster(
    @Body() dto: DeleteDto,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.vehicleService.deleteInsurerMaster(dto, meta);
    return ResponseFactory.success(null, "insurer master deleted successfully");
  }
}