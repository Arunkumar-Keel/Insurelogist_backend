import {
  BaseResponse,
  ResponseFactory
} from '@app/shared';
import {
  Controller,
  Get,
  Post,
  Put,
  Param,
  Body,
  Query,
  Req,
  UseGuards
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags
} from '@nestjs/swagger';
import { PaginationDto } from '../../master-management/dtos/pagination.dto';
import { InsurerBankBranchService } from './insurer-bank-branch.service';
import { CreateInsurerBankBranchDto, DeleteInsBankBranchDto, ListInsurerBankBranchDto, UpdateInsurerBankBranchDto } from '../dtos/insurer-bank-branch.dto';
import { InsBankBranchInterface } from '../interfaces/insurer-bank-branch.interface';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';
@ApiTags("Insurer-Vehicle-Bank-Branch")
@Controller('reference/insurer/bank-branch')
@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)

export class InsVehBankBranchController {
  constructor(private readonly insBankBranchService: InsurerBankBranchService) { }

  @Post()
  @ApiOperation({ summary: 'Create a new Insurer bank branch entry' })
  @ApiResponse({
    status: 201,
    description: 'Insurer bank branch created successfully',
    type: BaseResponse<CreateInsurerBankBranchDto>,
  })
  async create(
    @Body() dto: CreateInsurerBankBranchDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<InsBankBranchInterface>> {
    const meta = extractMeta(req);
    const created = await this.insBankBranchService.createBankBranch(dto, meta);
    return ResponseFactory.created(created, 'Insurer bank branch created successfully');
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get Insurer bank branch by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer bank branch retrieved successfully',
    type: BaseResponse<InsBankBranchInterface>,
  })
  async getById(
    @Param('id') id: string,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<InsBankBranchInterface>> {
    const meta = extractMeta(req);
    const bankBranch = await this.insBankBranchService.findById(id, meta);
    return ResponseFactory.success(bankBranch, 'Insurer bank branch retrieved successfully');
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update Insurer bank branch by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer bank branch updated successfully',
    type: BaseResponse<UpdateInsurerBankBranchDto>,
  })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateInsurerBankBranchDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<InsBankBranchInterface>> {
    const meta = extractMeta(req);
    const updated = await this.insBankBranchService.update({ ...dto, id }, meta);
    return ResponseFactory.success(updated, 'Insurer bank branch updated successfully');
  }

  @Get()
  @ApiOperation({ summary: 'List all Insurer bank branch entries with pagination' })
  @ApiResponse({
    status: 200,
    description: 'Insurer bank branch list retrieved successfully',
    type: BaseResponse,
  })
  async list(
    @Query() query: ListInsurerBankBranchDto,
  ): Promise<BaseResponse<any>> {
    const { page = 1, limit = 10, ...filters } = query;
    const { items, total, currentPage, totalPages } =
      await this.insBankBranchService.list({ page, limit, ...filters });

    return ResponseFactory.success(
      { items, total, page: currentPage, limit, totalPages },
      'Insurer bank branch list retrieved successfully',
    );
  }

  @Post('delete')
  @ApiOperation({ summary: 'Delete Insurer bank branch by one or more ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer bank branch deleted successfully',
    type: BaseResponse<null>,
  })
  async delete(
    @Body() body: DeleteInsBankBranchDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.insBankBranchService.delete(body.ids, meta);
    return ResponseFactory.success(null, 'Insurer bank branch deleted successfully');
  }
}
