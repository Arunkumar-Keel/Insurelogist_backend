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
  UseGuards,
  Req
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags
} from '@nestjs/swagger';
import { InsVehModelService } from './vehicle-model.service';
import { CreateInsurerModelDto, DeleteInsModelDto, InsurervehicleModelListDto, UpdateInsurerModelDto } from '../dtos/insurer-vehicle-model';
import { InsurerVehModelInterface } from '../interfaces/insurer-vehicle-model.interface';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';
@ApiTags("Insurer-Vehicle-Model")
@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
@Controller('reference/insurer/model')
export class InsVehModelController {
  constructor(private readonly insModelService: InsVehModelService) { }

  @Post()
  @ApiOperation({ summary: 'Create a Insurer vehicle model entry' })
  @ApiResponse({
    status: 201,
    description: 'Insurer vehicle model created successfully',
    type: BaseResponse<CreateInsurerModelDto>,
  })
  async create(
    @Body() dto: CreateInsurerModelDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<InsurerVehModelInterface>> {
    const meta = extractMeta(req);
    const created = await this.insModelService.createInsModel(dto, meta);
    return ResponseFactory.created(created, 'Insurer vehicle model created successfully');
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get Insurer vehicle model by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer vehicle model retrieved successfully',
    type: BaseResponse<InsurerVehModelInterface>,
  })
  async getById(
    @Param('id') id: string,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<InsurerVehModelInterface>> {
    const meta = extractMeta(req);
    const bankBranch = await this.insModelService.findById(id, meta);
    return ResponseFactory.success(bankBranch, 'Insurer vehicle model retrieved successfully');
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update Insurer vehicle model by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer vehicle model updated successfully',
    type: BaseResponse<UpdateInsurerModelDto>,
  })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateInsurerModelDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<InsurerVehModelInterface>> {
    const meta = extractMeta(req);
    const updated = await this.insModelService.update({ ...dto, id }, meta);
    return ResponseFactory.success(updated, 'Insurer vehicle model updated successfully');
  }

  @Get()
  @ApiOperation({ summary: 'List all Insurer vehicle model entries with pagination' })
  @ApiResponse({
    status: 200,
    description: 'Insurer vehicle model list retrieved successfully',
    type: BaseResponse,
  })
  async list(
    @Query() query: InsurervehicleModelListDto,
  ): Promise<BaseResponse<any>> {
    const { page = 1, limit = 10, ...filters } = query;
    const { items, total, currentPage, totalPages } =
      await this.insModelService.list({ page, limit, ...filters });

    return ResponseFactory.success(
      { items, total, page: currentPage, limit, totalPages },
      'Insurer vehicle model list retrieved successfully',
    );
  }

  @Post('delete')
  @ApiOperation({ summary: 'Delete Insurer vehicle model by one or more ids' })
  @ApiResponse({
    status: 200,
    description: 'Insurer vehicle model deleted successfully',
    type: BaseResponse<null>,
  })
  async delete(
    @Body() body: DeleteInsModelDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.insModelService.delete(body.ids, meta);
    return ResponseFactory.success(null, 'Insurer vehicle model deleted successfully');
  }
}
