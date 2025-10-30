import {
  BaseResponse,
  ResponseFactory,
} from '@app/shared';
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
} from '@nestjs/common';
import {
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { PaginationDto } from '../../master-management/dtos/pagination.dto';

import { CreateInsurerPreviousInsurerDto, DeleteprevInsMasterDto, PrevInsurerListDto, UpdateInsurerPreviousInsurerDto } from '../dtos/previous-insurer-master.dto';
import { InsurerPreviousInsurer } from '../interfaces/prev-insurer-master.interface';
import { InsurerPreviousInsurerService } from './prev-insurer-master.service';

@ApiTags('Previous Insurer Master')
@Controller('reference/motor/insurer/previous-insurer')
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
  ): Promise<BaseResponse<InsurerPreviousInsurer>> {
    const created = await this.prevInsurerService.createPreviousInsurer(dto);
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
  ): Promise<BaseResponse<InsurerPreviousInsurer>> {
    const insurer = await this.prevInsurerService.findById(id);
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
  ): Promise<BaseResponse<InsurerPreviousInsurer>> {
    const updated = await this.prevInsurerService.update({ ...dto, id });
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
  ): Promise<BaseResponse<null>> {
    await this.prevInsurerService.delete(body.ids);
    return ResponseFactory.success(null, 'Previous Insurer deleted successfully');
  }
}
