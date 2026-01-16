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
import { InsurerBankService } from './insurer-bank.service';
import { CreateInsurerBankDto, DeleteInsBankDto, InsurerBankListDto, UpdateInsurerBankDto } from '../dtos/insurer-bank.dto';
import { InsurerBankInterface } from '../interfaces/insurer-bank.interface';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';
@ApiTags("Insurer-Bank")
@Controller('reference/insurer/bank')
@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class InsurerBankController {
  constructor(private readonly bankService: InsurerBankService) { }

  @Post()
  @ApiOperation({ summary: 'Create a new Insurer Bank entry' })
  @ApiResponse({
    status: 201,
    description: 'Insurer Bank created successfully',
    type: BaseResponse<CreateInsurerBankDto>,
  })
  async create(
    @Body() dto: CreateInsurerBankDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<InsurerBankInterface>> {
    const meta = extractMeta(req);
    const created = await this.bankService.createBank(dto, meta);
    return ResponseFactory.created(created, 'Insurer Bank created successfully');
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get Insurer Bank by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Bank retrieved successfully',
    type: BaseResponse<InsurerBankInterface>,
  })
  async getById(
    @Param('id') id: string,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<InsurerBankInterface>> {
    const meta = extractMeta(req);
    const bank = await this.bankService.findById(id, meta);
    return ResponseFactory.success(bank, 'Insurer Bank retrieved successfully');
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update Insurer Bank by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Bank updated successfully',
    type: BaseResponse<UpdateInsurerBankDto>,
  })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateInsurerBankDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<InsurerBankInterface>> {
    const meta = extractMeta(req);
    const updated = await this.bankService.update({ ...dto, id }, meta);
    return ResponseFactory.success(updated, 'Insurer Bank updated successfully');
  }

  @Get()
  @ApiOperation({ summary: 'List all Insurer Bank entries with pagination' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Bank list retrieved successfully',
    type: BaseResponse,
  })
  async list(
    @Query() query: InsurerBankListDto,
  ): Promise<BaseResponse<any>> {
    const { page = 1, limit = 10, ...filters } = query;
    const { items, total, currentPage, totalPages } =
      await this.bankService.list({ page, limit, ...filters });

    return ResponseFactory.success(
      { items, total, page: currentPage, limit, totalPages },
      'Insurer Bank list retrieved successfully',
    );
  }

  @Post('delete')
  @ApiOperation({ summary: 'Delete Insurer Bank by one or more ids' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Bank deleted successfully',
    type: BaseResponse<null>,
  })
  async delete(
    @Body() body: DeleteInsBankDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.bankService.delete(body.ids, meta);
    return ResponseFactory.success(null, 'Insurer Bank deleted successfully');
  }
}
