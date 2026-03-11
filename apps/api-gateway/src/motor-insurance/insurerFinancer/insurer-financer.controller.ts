import {
  BaseResponse,
  ResponseFactory
} from '@app/shared';
import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Query,
  Param,
  Req,
  UseGuards
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags
} from '@nestjs/swagger';
import {
  CreateInsurerFinancerDto,
  DeleteInsFinancerDto,
  InsurerFinancerListDto,
  UpdateInsurerFinancerDto
} from '../dtos/insurer-financer.dto';
import { InsurerFinancer } from '../interfaces/insurer-financer.interface';
import { InsurerFinancerService } from './insurer-financer.service';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';


@ApiTags("Insurer-Financer")
@Controller('reference/insurer/financer')
 @ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class InsurerFinancerController {
  constructor(private readonly financerService: InsurerFinancerService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new Insurer Financer entry' })
  @ApiResponse({
    status: 201,
    description: 'Insurer Financer created successfully',
    type: BaseResponse<CreateInsurerFinancerDto>,
  })
  async create(
    @Body() dto: CreateInsurerFinancerDto,
    @Req() req: ExpressRequest,
    
    
  ): Promise<BaseResponse<InsurerFinancer>> {
     const meta = extractMeta(req);
    const created = await this.financerService.createFinancer(dto,meta);
    return ResponseFactory.created(created, 'Insurer Financer created successfully');
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get Insurer Financer by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Financer retrieved successfully',
    type: BaseResponse<InsurerFinancer>,
  })
  async getById(
    @Param('id') id: string,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<InsurerFinancer>> {
    const meta = extractMeta(req);
    const financer = await this.financerService.findById(id,meta);
    return ResponseFactory.success(financer, 'Insurer Financer retrieved successfully');
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update Insurer Financer by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Financer updated successfully',
    type: BaseResponse<UpdateInsurerFinancerDto>,
  })
  async update(
    @Param('id') id: string,
    @Req() req: ExpressRequest,
    @Body() dto: UpdateInsurerFinancerDto,
  ): Promise<BaseResponse<InsurerFinancer>> {
    const updated = await this.financerService.update({ ...dto, id });
    return ResponseFactory.success(updated, 'Insurer Financer updated successfully');
  }

  @Get()
  @ApiOperation({ summary: 'List all Insurer Financer entries with pagination' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Financer list retrieved successfully',
    type: BaseResponse,
  })
  async list(
    @Query() query: InsurerFinancerListDto,
  ): Promise<BaseResponse<any>> {
    const { page = 1, limit = 10, ...filters } = query;
    const { items, total, currentPage, totalPages } =
      await this.financerService.list({ page, limit, ...filters });

    return ResponseFactory.success(
      { items, total, page: currentPage, limit, totalPages },
      'Insurer Financer list retrieved successfully',
    );
  }

  @Post('delete')
  @ApiOperation({ summary: 'Delete one or more Insurer Financers' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Financer(s) deleted successfully',
    type: BaseResponse<null>,
  })
  async delete(
    @Body() body: DeleteInsFinancerDto,
    @Req() req: ExpressRequest
  ): Promise<BaseResponse<null>> {
      const meta = extractMeta(req);
    await this.financerService.delete(body.ids,meta);
    return ResponseFactory.success(null, 'Insurer Financer(s) deleted successfully');
  }
}