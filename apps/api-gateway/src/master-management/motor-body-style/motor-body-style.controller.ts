
import { Controller, Get, Post, Body, Param, Delete, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateBranchWithAddressDto, UpdateBranchWithAddressDto } from '../dtos/branch-address-map.dto';
import { PaginationDto } from '../dtos/pagination.dto';
import { MotorBodyStyleService } from './motor-body-style.service';
import { CreateBodyStyleDto, UpdateBodyStyleDto } from '../dtos/motor-body-style.dto';

@ApiTags("Vehicle Body Style")
@Controller("reference")
export class MotorBodyStyleController {
  constructor(private readonly vehicleService : MotorBodyStyleService) {}

     
       @Post("motor/bodystyle")
       @ApiOperation({ summary: "Create a new body style" })
       @ApiResponse({ status: 201, description: "Body style created successfully", type: BaseResponse<CreateBodyStyleDto> })
       async createBodyStyle(@Body() dto: CreateBodyStyleDto): Promise<BaseResponse<CreateBodyStyleDto>> {     
         const bodyStyle = await this.vehicleService.createBodyStyle(dto);
         return ResponseFactory.created(bodyStyle, "Body style created successfully");
       }
     
       @Get("motor/bodystyle/:id")
       @ApiOperation({ summary: "Get a body style by ID" })
       @ApiTags('Vehicle Body Style')
       @ApiResponse({ status: 200, description: "Body style retrieved successfully", type: BaseResponse<CreateBodyStyleDto> })
       async getBodyStyle(@Param("id") id: string): Promise<BaseResponse<CreateBodyStyleDto>> {
        console.log('idddddddddddddddd', id);
        
         const bodyStyle = await this.vehicleService.getBodyStyle(id);
         return ResponseFactory.success(bodyStyle, "Body style retrieved successfully");
       }
     
       @Put("motor/bodystyle/:id")
       @ApiOperation({ summary: "Update a body style by ID" })
       @ApiTags('Vehicle Body Style')
       @ApiResponse({ status: 200, description: "Body style updated successfully", type: BaseResponse<UpdateBodyStyleDto> })
       async updateBodyStyle(@Param("id") id: string, @Body() dto: UpdateBodyStyleDto): Promise<BaseResponse<UpdateBodyStyleDto>> {
         const updatedBodyStyle = await this.vehicleService.updateBodyStyle({ ...dto, id });
         return ResponseFactory.success(updatedBodyStyle, "Body style updated successfully");
       }
     
       @Get("motor/bodystyles")
       @ApiOperation({ summary: "List all body styles with pagination" })
       @ApiTags('Vehicle Body Style')
       @ApiResponse({
         status: 200,
         description: "Body styles retrieved successfully",
         type: BaseResponse,
       })
       async listBodyStyles(@Query() query: PaginationDto): Promise<BaseResponse<any>> {
         const { page = 1, limit = 10 } = query;
         const { items, total, currentPage, totalPages } = await this.vehicleService.listBodyStyles({ page, limit });
     
         return ResponseFactory.success(
           { items, total, page: currentPage, limit, totalPages },
           "Body styles retrieved successfully"
         );
       }
     
       @Post("motor/bodystyle/:id")
       @ApiOperation({ summary: "Delete a body style by ID" })
       @ApiTags('Vehicle Body Style')
       @ApiResponse({ status: 200, description: "Body style deleted successfully", type: BaseResponse<null> })
       async deleteBodyStyle(@Param("id") id: string): Promise<BaseResponse<null>> {
         await this.vehicleService.deleteBodyStyle(id);
         return ResponseFactory.success(null, "Body style deleted successfully");
       }
}