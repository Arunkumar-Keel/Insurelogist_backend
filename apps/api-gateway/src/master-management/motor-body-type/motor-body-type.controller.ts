
import { Controller, Get, Post, Body, Param, Delete, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { PaginationDto } from '../dtos/pagination.dto';
import { MotorBodyTypeService } from './motor-body-type.service';
import { CreateBodyTypeDto, UpdateBodyTypeDto } from '../dtos/motor-body-type.dto';

@ApiTags("Vehicle Body Type")
@Controller("reference")
export class MotorBodyTypeController {
  constructor(private readonly vehicleService : MotorBodyTypeService) {}

        @Post("motor/body_type")
        @ApiOperation({ summary: "Create a new body type" })
        @ApiTags('Vehicle Body Type')
        @ApiResponse({ status: 201, description: "Body type created successfully", type: BaseResponse<CreateBodyTypeDto> })
        async createBodyType(@Body() dto: CreateBodyTypeDto): Promise<BaseResponse<CreateBodyTypeDto>> {
          console.log('reqqqqqqqqq', dto);
      
          const bodyType = await this.vehicleService.createBodyType(dto);
          return ResponseFactory.created(bodyType, "Body type created successfully");
        }
      
        @Get("motor/body_type/:id")
        @ApiOperation({ summary: "Get a body type by ID" })
        @ApiTags('Vehicle Body Type')
        @ApiResponse({ status: 200, description: "Body type retrieved successfully", type: BaseResponse<CreateBodyTypeDto> })
        async getBodyType(@Param("id") id: string): Promise<BaseResponse<any>> {
          const bodyType = await this.vehicleService.getBodyType(id);
          return ResponseFactory.success(bodyType, "Body type retrieved successfully");
        }
      
        @Put("motor/body_type/:id")
        @ApiOperation({ summary: "Update a body style by ID" })
        @ApiTags('Vehicle Body Type')
        @ApiResponse({ status: 200, description: "Body type updated successfully", type: BaseResponse})
        async updateBodyType(@Param("id") id: string, @Body() dto: UpdateBodyTypeDto): Promise<BaseResponse<any>> {
          const updatedBodyType = await this.vehicleService.updateBodyType({ ...dto, id });
          return ResponseFactory.success(updatedBodyType, "Body type updated successfully");
        }
      
        @Get("motor/body_type")
        @ApiOperation({ summary: "List all body styles with pagination" })
        @ApiTags('Vehicle Body Type')
        @ApiResponse({
          status: 200,
          description: "Body types retrieved successfully",
          type: BaseResponse,
        })
        async listBodyTypes(@Query() query: PaginationDto): Promise<BaseResponse<any>> {
          const { page = 1, limit = 10,  ...filters  } = query;
          const { items, total, currentPage, totalPages } = await this.vehicleService.listBodyType({ page, limit ,  ...filters 
 });
      
          return ResponseFactory.success(
            { items, total, page: currentPage, limit, totalPages },
            "Body types retrieved successfully"
          );
        }
      
        @Post("motor/body_type/:id")
        @ApiOperation({ summary: "Delete a body type by ID" })
        @ApiTags('Vehicle Body Type')
        @ApiResponse({ status: 200, description: "Body type deleted successfully", type: BaseResponse<null> })
        async deleteBodyType(@Param("id") id: string): Promise<BaseResponse<null>> {
          console.log('iddddddddd', id);
          await this.vehicleService.deleteBodyType(id);
          return ResponseFactory.success(null, "Body type deleted successfully");
        }

    }