
import { Controller, Get, Post, Body, Param, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { GeneralBankBranchService } from './general-banl-branch.service';
import { CreateBranchWithAddressDto, ListInsurerBankBranchDto, UpdateBranchWithAddressDto } from '../dtos/branch-address-map.dto';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';

@ApiTags("General Branch")
@Controller("reference")
export class GeneralBankBranchController {
  constructor(private readonly generalBankBranchService: GeneralBankBranchService) {}

       @Post('general/branch')
      @ApiOperation({ summary: 'Create a new branch with address' })
      @ApiResponse({ status: 201, description: 'Branch created successfully', type: BaseResponse })
      async createBranch(@Body() dto: CreateBranchWithAddressDto): Promise<BaseResponse<any>> {
        const branch = await this.generalBankBranchService.createBranch(dto);
        return ResponseFactory.created(branch, 'Branch created successfully');
      }
    
      @Get('general/branch/:id')
      @ApiOperation({ summary: 'Get branch by ID' })
      @ApiResponse({ status: 200, description: 'Branch retrieved successfully', type: BaseResponse })
      async getBranch(@Param('id') id: string): Promise<BaseResponse<any>> {
        const branch = await this.generalBankBranchService.getBranch(id);
        return ResponseFactory.success(branch, 'Branch retrieved successfully');
      }
    
      @Put('general/branch/:id')
@ApiOperation({ summary: 'Update branch with address and contacts' })
@ApiParam({ name: 'id', description: 'Branch ID (UUID)' })
async updateBranch(@Param('id') id: string, @Body() dto: UpdateBranchWithAddressDto) {
  const updatedBranch = await this.generalBankBranchService.updateBranch(id, dto);
  return ResponseFactory.success(updatedBranch, 'Branch updated successfully');
}
      @Get('general/branch')
      @ApiOperation({ summary: 'List all branches with pagination' })
      @ApiResponse({ status: 200, description: 'Branches retrieved successfully', type: BaseResponse })
      async listBranches(@Query() query: ListInsurerBankBranchDto): Promise<BaseResponse<any>> {
        const { page = 1, limit = 10 , ...filters} = query;
        const { items, total, currentPage, totalPages } = await this.generalBankBranchService.listBranches({ page, limit , ...filters });
        return ResponseFactory.success({ items, total, page: currentPage, limit, totalPages }, 'Branches retrieved successfully');
      }
    
      @Post('general/branch-delete')
      @ApiOperation({ summary: 'Delete branch by ID' })
      @ApiResponse({ status: 200, description: 'Branch deleted successfully', type: BaseResponse })
      async deleteBranch(@Body() dto: DeleteDto): Promise<BaseResponse<null>> {
        await this.generalBankBranchService.deleteBranch(dto);
        return ResponseFactory.success(null, 'Branch deleted successfully');
      }
    
}