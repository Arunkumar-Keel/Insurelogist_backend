
import { Controller, Get, Post, Body, Param, Delete, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { GeneralBankBranchService } from './general-banl-branch.service';
import { CreateBranchWithAddressDto, ListInsurerBankBranchDto, UpdateBranchWithAddressDto } from '../dtos/branch-address-map.dto';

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
    
      @Get('branch/:id')
      @ApiOperation({ summary: 'Get branch by ID' })
      @ApiResponse({ status: 200, description: 'Branch retrieved successfully', type: BaseResponse })
      async getBranch(@Param('id') id: string): Promise<BaseResponse<any>> {
        const branch = await this.generalBankBranchService.getBranch(id);
        return ResponseFactory.success(branch, 'Branch retrieved successfully');
      }
    
      @Put('branch')
@ApiOperation({ summary: 'Update branch with address' })
async updateBranch(@Body() dto: UpdateBranchWithAddressDto) {
  const updatedBranch = await this.generalBankBranchService.updateBranch(dto);
  return ResponseFactory.success(updatedBranch, 'Branch updated successfully');
}
      @Get('branches')
      @ApiOperation({ summary: 'List all branches with pagination' })
      @ApiResponse({ status: 200, description: 'Branches retrieved successfully', type: BaseResponse })
      async listBranches(@Query() query: ListInsurerBankBranchDto): Promise<BaseResponse<any>> {
        const { page = 1, limit = 10 , ...filters} = query;
        const { items, total, currentPage, totalPages } = await this.generalBankBranchService.listBranches({ page, limit , ...filters });
        return ResponseFactory.success({ items, total, page: currentPage, limit, totalPages }, 'Branches retrieved successfully');
      }
    
      @Post('branch/:id')
      @ApiOperation({ summary: 'Delete branch by ID' })
      @ApiResponse({ status: 200, description: 'Branch deleted successfully', type: BaseResponse })
      async deleteBranch(@Param('id') id: string): Promise<BaseResponse<null>> {
        await this.generalBankBranchService.deleteBranch(id);
        return ResponseFactory.success(null, 'Branch deleted successfully');
      }
    
}