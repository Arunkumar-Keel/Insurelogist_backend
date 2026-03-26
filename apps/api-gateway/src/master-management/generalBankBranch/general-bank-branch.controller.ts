
import { Controller, Get, Post, Body, Param, Put, Query, UseGuards, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { GeneralBankBranchService } from './general-banl-branch.service';
import { CreateBranchWithAddressDto, ListInsurerBankBranchDto, UpdateBranchWithAddressDto } from '../dtos/branch-address-map.dto';
import { DeleteDto } from '@app/shared/dtos/pagination.dto';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';

@ApiTags("General Branch")
@Controller("reference")

export class GeneralBankBranchController {
  constructor(private readonly generalBankBranchService: GeneralBankBranchService) { }

  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post('general/branch')
  @ApiOperation({ summary: 'Create a new branch with address' })
  @ApiResponse({ status: 201, description: 'Branch created successfully', type: BaseResponse })
  async createBranch(@Body() dto: CreateBranchWithAddressDto, @Req() req: ExpressRequest,
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const branch = await this.generalBankBranchService.createBranch(dto, meta);
    return ResponseFactory.created(branch, 'Branch created successfully');
  }

  
  @Get('general/branch/:id')
  @ApiOperation({ summary: 'Get branch by ID' })
  @ApiResponse({ status: 200, description: 'Branch retrieved successfully', type: BaseResponse })
  async getBranch(@Param('id') id: string,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<any>> {
    const meta = extractMeta(req);
    const branch = await this.generalBankBranchService.getBranch(id, meta);
    return ResponseFactory.success(branch, 'Branch retrieved successfully');
  }

  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Put('general/branch/:id')
  @ApiOperation({ summary: 'Update branch with address and contacts' })
  @ApiParam({ name: 'id', description: 'Branch ID (UUID)' })
  async updateBranch(@Param('id') id: string, @Body() dto: UpdateBranchWithAddressDto, @Req() req: ExpressRequest
  ) {
    const meta = extractMeta(req);
    const updatedBranch = await this.generalBankBranchService.updateBranch(id, dto, meta);
    return ResponseFactory.success(updatedBranch, 'Branch updated successfully');
  }
  @Get('general/branch')
  @ApiOperation({ summary: 'List all branches with pagination' })
  @ApiResponse({ status: 200, description: 'Branches retrieved successfully', type: BaseResponse })
  async listBranches(@Query() query: ListInsurerBankBranchDto): Promise<BaseResponse<any>> {
    const { page, limit, ...filters } = query;
    const { items, total, currentPage, totalPages } = await this.generalBankBranchService.listBranches({ page, limit, ...filters });
    return ResponseFactory.success({ items, total, page: currentPage, limit, totalPages }, 'Branches retrieved successfully');
  }

  @ApiBearerAuth('access-token')
  @UseGuards(JwtTokenGuard)
  @Post('general/branch-delete')
  @ApiOperation({ summary: 'Delete branch by ID' })
  @ApiResponse({ status: 200, description: 'Branch deleted successfully', type: BaseResponse })
  async deleteBranch(@Body() dto: DeleteDto, @Req() req: ExpressRequest
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.generalBankBranchService.deleteBranch(dto, meta);
    return ResponseFactory.success(null, 'Branch deleted successfully');
  }

}