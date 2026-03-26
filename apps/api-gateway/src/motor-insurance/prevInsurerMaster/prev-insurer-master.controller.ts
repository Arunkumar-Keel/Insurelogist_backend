import {
  BaseResponse,
  ResponseFactory,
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
  Req,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CreateInsurerPreviousInsurerDto, DeleteprevInsMasterDto, PrevInsurerListDto, UpdateInsurerPreviousInsurerDto } from '../dtos/previous-insurer-master.dto';
import { InsurerPreviousInsurer } from '../interfaces/prev-insurer-master.interface';
import { InsurerPreviousInsurerService } from './prev-insurer-master.service';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';
@ApiTags('Previous Insurer Master')
@Controller('reference/insurer/previous-insurer')
 @ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class InsurerPreviousInsurerController {
  constructor(
    private readonly prevInsurerService: InsurerPreviousInsurerService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a new Previous Insurer entry' })
  @ApiResponse({
    status: 201,
    description: 'Previous Insurer created successfully',
    type: BaseResponse<CreateInsurerPreviousInsurerDto>,
  })
  async create(
    @Body() dto: CreateInsurerPreviousInsurerDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<InsurerPreviousInsurer>> {
        const meta = extractMeta(req);
    const created = await this.prevInsurerService.createPreviousInsurer(dto,meta);
    return ResponseFactory.created(
      created,
      'Previous Insurer created successfully',
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get Previous Insurer by ID' })
  @ApiResponse({
    status: 200,
    description: 'Previous Insurer retrieved successfully',
    type: BaseResponse<InsurerPreviousInsurer>,
  })
  async getById(
    @Param('id') id: string,
        @Req() req: ExpressRequest,
  ): Promise<BaseResponse<InsurerPreviousInsurer>> {
       const meta = extractMeta(req);
    const insurer = await this.prevInsurerService.findById(id,meta);
    return ResponseFactory.success(
      insurer,
      'Previous Insurer retrieved successfully',
    );
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update Previous Insurer by ID' })
  @ApiResponse({
    status: 200,
    description: 'Previous Insurer updated successfully',
    type: BaseResponse<UpdateInsurerPreviousInsurerDto>,
  })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateInsurerPreviousInsurerDto,
        @Req() req: ExpressRequest,
  ): Promise<BaseResponse<InsurerPreviousInsurer>> {
       const meta = extractMeta(req);
    const updated = await this.prevInsurerService.update({ ...dto, id },meta);
    return ResponseFactory.success(
      updated,
      'Previous Insurer updated successfully',
    );
  }

  @Get()
  @ApiOperation({
    summary: 'List all Previous Insurer entries with pagination',
  })
  @ApiResponse({
    status: 200,
    description: 'Previous Insurer list retrieved successfully',
    type: BaseResponse,
  })
  async list(
    @Query() query: PrevInsurerListDto,
  ): Promise<BaseResponse<any>> {
    const { page = 1, limit = 10, ...filters } = query;
    const { items, total, currentPage, totalPages } =
      await this.prevInsurerService.list({ page, limit , ...filters});
    return ResponseFactory.success(
      { items, total, page: currentPage, limit, totalPages },
      'Previous Insurer list retrieved successfully',
    );
  }

  @Post('delete')
  @ApiOperation({ summary: 'Delete Previous Insurer by one or more ID' })
  @ApiResponse({
    status: 200,
    description: 'Previous Insurer deleted successfully',
    type: BaseResponse<null>,
  })
  async delete(
    @Body() body: DeleteprevInsMasterDto,
        @Req() req: ExpressRequest,
  ): Promise<BaseResponse<null>> {
        const meta = extractMeta(req);
    await this.prevInsurerService.delete(body.ids,meta);
    return ResponseFactory.success(null, 'Previous Insurer deleted successfully');
  }
}
