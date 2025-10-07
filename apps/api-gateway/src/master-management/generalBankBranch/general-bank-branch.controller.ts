
import { Controller, Get, Post, Body, Param, Delete, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { GeneralBankBranchService } from './general-banl-branch.service';
import { CreateBranchWithAddressDto, UpdateBranchWithAddressDto } from '../dtos/branch-address-map.dto';
import { PaginationDto } from '../dtos/pagination.dto';

@ApiTags("General Branch")
@Controller("reference")
export class GeneralBankBranchController {
  constructor(private readonly generalBankBranchService: GeneralBankBranchService) {}

       @Post('branch')
      @ApiOperation({ summary: 'Create a new branch with address' })
      @ApiResponse({ status: 201, description: 'Branch created successfully', type: BaseResponse })
      async createBranch(@Body() dto: CreateBranchWithAddressDto): Promise<BaseResponse<any>> {
        console.log('Creating branch:', dto);
        const branch = await this.generalBankBranchService.createBranch(dto);
        return ResponseFactory.created(branch, 'Branch created successfully');
      }
    
      @Get('branch/:iplBankBranchId')
      @ApiOperation({ summary: 'Get branch by ID' })
      @ApiResponse({ status: 200, description: 'Branch retrieved successfully', type: BaseResponse })
      async getBranch(@Param('iplBankBranchId') iplBankBranchId: string): Promise<BaseResponse<any>> {
        const branch = await this.generalBankBranchService.getBranch(iplBankBranchId);
        return ResponseFactory.success(branch, 'Branch retrieved successfully');
      }
    
      @Put('branch/:iplBankBranchId')
      @ApiOperation({ summary: 'Update branch with address by ID' })
      @ApiResponse({ status: 200, description: 'Branch updated successfully', type: BaseResponse })
      async updateBranch(
        @Param('iplBankBranchId') iplBankBranchId: string,
        @Body() dto: UpdateBranchWithAddressDto
      ): Promise<BaseResponse<any>> {
        const updatedBranch = await this.generalBankBranchService.updateBranch({ ...dto, iplBankBranchId });
        return ResponseFactory.success(updatedBranch, 'Branch updated successfully');
      }
    
      @Get('branches')
      @ApiOperation({ summary: 'List all branches with pagination' })
      @ApiResponse({ status: 200, description: 'Branches retrieved successfully', type: BaseResponse })
      async listBranches(@Query() query: PaginationDto): Promise<BaseResponse<any>> {
        const { page = 1, limit = 10 } = query;
        const { items, total, currentPage, totalPages } = await this.generalBankBranchService.listBranches({ page, limit });
        return ResponseFactory.success({ items, total, page: currentPage, limit, totalPages }, 'Branches retrieved successfully');
      }
    
      @Delete('branch/:iplBankBranchId')
      @ApiOperation({ summary: 'Delete branch by ID' })
      @ApiResponse({ status: 200, description: 'Branch deleted successfully', type: BaseResponse })
      async deleteBranch(@Param('iplBankBranchId') iplBankBranchId: string): Promise<BaseResponse<null>> {
        await this.generalBankBranchService.deleteBranch(iplBankBranchId);
        return ResponseFactory.success(null, 'Branch deleted successfully');
      }
    
}