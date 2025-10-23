import { 
  BaseResponse,
  ResponseFactory
} from '@app/shared';
import {
  Controller, Get, Post, Put, Delete, Param, Body, Query
} from '@nestjs/common';
import {
  ApiOperation, ApiResponse, ApiTags
} from '@nestjs/swagger';
import {
  CreateInsurerKeyValueStoreDto,
  UpdateInsurerKeyValueStoreDto
} from '../dtos/insurer-key-value-store.dto';
import { InsurerKeyValueStoreInterface } from '../interfaces/insurer-key-value-store.interface';
import { InsuranceKeyValueStoreService } from './insur-key-value-store.service';
import { BulkDeleteDto, InsurerkeyvaluestoreList } from './insur-key-store.dto';

@ApiTags('Insurer Key Value Store')
@Controller('reference/motor/insurer/key_value_store')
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
  ): Promise<BaseResponse<InsurerKeyValueStoreInterface>> {
    const created = await this.keyValueStoreService.createKeyValueStore(dto);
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
  ): Promise<BaseResponse<InsurerKeyValueStoreInterface>> {
    const store = await this.keyValueStoreService.findById(id);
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
  ): Promise<BaseResponse<InsurerKeyValueStoreInterface>> {
    const updated = await this.keyValueStoreService.update({ ...dto, id });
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
  ): Promise<BaseResponse<null>> {
    await this.keyValueStoreService.bulkDelete(body.ids);
    return ResponseFactory.success(null, 'Key Value Store deleted successfully');
  }
}
