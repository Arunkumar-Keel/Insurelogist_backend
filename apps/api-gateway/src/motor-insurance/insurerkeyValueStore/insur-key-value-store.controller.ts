import { 
  BaseResponse,
  ResponseFactory
} from '@app/shared';
import {
  Controller, Get, Post, Put, Param, Body, Query,
  Req,
  UseGuards
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation, ApiResponse, ApiTags
} from '@nestjs/swagger';
import {
  CreateInsurerKeyValueStoreDto,
  UpdateInsurerKeyValueStoreDto
} from '../dtos/insurer-key-value-store.dto';
import { InsurerKeyValueStoreInterface } from '../interfaces/insurer-key-value-store.interface';
import { InsuranceKeyValueStoreService } from './insur-key-value-store.service';
import { BulkDeleteDto, InsurerkeyvaluestoreList } from './insur-key-store.dto';
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from '../../auth/guards/jwt-auth.guard';

@ApiTags('Insurer Key Value Store')
@Controller('reference/insurer/key_value_store')
 @ApiBearerAuth('access-token')
@UseGuards(JwtTokenGuard)
export class InsuranceKeyValueStoreController {
  constructor(
    private readonly keyValueStoreService: InsuranceKeyValueStoreService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a new Insurer Key Value Store entry' })
  @ApiResponse({
    status: 201,
    description: 'Key Value Store created successfully',
    type: BaseResponse<CreateInsurerKeyValueStoreDto>,
  })
  async createStore(
    @Body() dto: CreateInsurerKeyValueStoreDto,
    @Req() req: ExpressRequest,
    
  ): Promise<BaseResponse<InsurerKeyValueStoreInterface>> {
    const meta = extractMeta(req);
    const created = await this.keyValueStoreService.createKeyValueStore(dto,meta);
    return ResponseFactory.created(created, 'Key Value Store created successfully');
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get Insurer Key Value Store by ID' })
  @ApiResponse({
    status: 200,
    description: 'Key Value Store retrieved successfully',
    type: BaseResponse<InsurerKeyValueStoreInterface>,
  })
  async getById(
    @Param('id') id: string,
   @Req() req: ExpressRequest

  ): Promise<BaseResponse<InsurerKeyValueStoreInterface>> {
        const meta = extractMeta(req);
    const store = await this.keyValueStoreService.findById(id,meta);
    return ResponseFactory.success(store, 'Key Value Store retrieved successfully');
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update Insurer Key Value Store by ID' })
  @ApiResponse({
    status: 200,
    description: 'Key Value Store updated successfully',
    type: BaseResponse<UpdateInsurerKeyValueStoreDto>,
  })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateInsurerKeyValueStoreDto,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<InsurerKeyValueStoreInterface>> {
     const meta = extractMeta(req);
    const updated = await this.keyValueStoreService.update({ ...dto, id },meta);
    return ResponseFactory.success(updated, 'Key Value Store updated successfully');
  }

  @Get()
  @ApiOperation({ summary: 'List all Insurer Key Value Store entries with filters and pagination' })
  @ApiResponse({
    status: 200,
    description: 'Key Value Store list retrieved successfully',
    type: BaseResponse,
  })
  async list(@Query() query: InsurerkeyvaluestoreList): Promise<BaseResponse<any>> {
    const result = await this.keyValueStoreService.list(query);
    return ResponseFactory.success(result, 'Key Value Store list retrieved successfully');
  }

  @Post('delete')
  @ApiOperation({ summary: 'Bulk delete Insurer Key Value Store entries' })
  @ApiResponse({
    status: 200,
    description: 'Selected Key Value Store entries deleted successfully',
    type: BaseResponse<null>,
  })
  async bulkDelete(
    @Body() body: BulkDeleteDto,
    @Req() req: ExpressRequest

  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.keyValueStoreService.bulkDelete(body.ids,meta);
    return ResponseFactory.success(null, 'Key Value Store deleted successfully');
  }
}
