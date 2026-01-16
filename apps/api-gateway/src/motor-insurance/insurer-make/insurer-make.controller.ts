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
import { PaginationDto } from '../../master-management/dtos/pagination.dto';
import { InsurerMakeInterface } from '../interfaces/insurer-make.interface';
import { CreateInsurerMakeDto, DeleteInsMakeDto, UpdateInsurerMakeDto } from '../dtos/insurer-make.dto';
import { InsMakeService } from './insurer-make.service';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@ApiTags("Insurer-Vehicle-Make")
@Controller('reference/insurer/make')
@ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class InsMakeController {
  constructor(private readonly insMakeService: InsMakeService) {}

  @Post()
  @ApiOperation({ summary: 'Create a Insurer vehicle make entry' })
  @ApiResponse({
    status: 201,
    description: 'Insurer vehicle make created successfully',
    type: BaseResponse<CreateInsurerMakeDto>,
  })
  async create(
    @Body() dto: CreateInsurerMakeDto,
     @Req() req: ExpressRequest,
  ): Promise<BaseResponse<InsurerMakeInterface>> {
    const meta = extractMeta(req);
    const created = await this.insMakeService.createInsMake(dto,meta);
    return ResponseFactory.created(created, 'Insurer vehicle make created successfully');
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get Insurer vehicle make by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer vehicle make retrieved successfully',
    type: BaseResponse<InsurerMakeInterface>,
  })
  async getById(
    @Param('id') id: string,
   @Req() req: ExpressRequest,
  ): Promise<BaseResponse<InsurerMakeInterface>> {
        const meta = extractMeta(req);
    const bankBranch = await this.insMakeService.findById(id,meta);
    return ResponseFactory.success(bankBranch, 'Insurer vehicle make retrieved successfully');
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update Insurer vehicle make by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer vehicle make updated successfully',
    type: BaseResponse<UpdateInsurerMakeDto>,
  })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateInsurerMakeDto,
        @Req() req: ExpressRequest,
  ): Promise<BaseResponse<InsurerMakeInterface>> {
       const meta = extractMeta(req);
    const updated = await this.insMakeService.update({ ...dto, id }, meta,);
    return ResponseFactory.success(updated, 'Insurer vehicle make updated successfully');
  }

  @Get()
  @ApiOperation({ summary: 'List all Insurer vehicle make entries with pagination' })
  @ApiResponse({
    status: 200,
    description: 'Insurer vehicle make list retrieved successfully',
    type: BaseResponse,
  })
  async list(
    @Query() query: PaginationDto,
  ): Promise<BaseResponse<any>> {
    const { page = 1, limit = 10, ...filters  } = query;
    const { items, total, currentPage, totalPages } =
      await this.insMakeService.list({ page, limit, ...filters });

    return ResponseFactory.success(
      { items, total, page: currentPage, limit, totalPages },
      'Insurer vehicle make list retrieved successfully',
    );
  }

 @Post('delete')
  @ApiOperation({ summary: 'Delete Insurer vehicle make by one or more ids' })
  @ApiResponse({
    status: 200,
    description: 'Insurer vehicle make deleted successfully',
    type: BaseResponse<null>,
  })
  async delete(
    @Body() body: DeleteInsMakeDto,
        @Req() req: ExpressRequest,

  ): Promise<BaseResponse<null>> {
        const meta = extractMeta(req);

    await this.insMakeService.delete(body.ids,meta);
    return ResponseFactory.success(null, 'Insurer vehicle make deleted successfully');
  }
}
