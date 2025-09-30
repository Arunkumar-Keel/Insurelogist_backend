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
import { PaginationDto } from '../../master-management/dtos/pagination.dto';
import {
    CreateInsurerKeyValueStoreDto,
    UpdateInsurerKeyValueStoreDto
} from '../dtos/insurer-key-value-store.dto';
import { InsurerKeyValueStore } from '../interfaces/insurer-key-value-store.interface';
import { InsuranceKeyValueStoreService } from './insur-key-value-store.service';

@ApiTags('Insurer Key Value Store')
@Controller('reference/motor/insurer/key_value_store')
export class InsuranceKeyValueStoreController {
    constructor(
        private readonly keyValueStoreService: InsuranceKeyValueStoreService,
    ) { }

    @Post()
    @ApiOperation({ summary: 'Create a new Insurer Key Value Store entry' })
    @ApiResponse({
        status: 201,
        description: 'Key Value Store created successfully',
        type: BaseResponse<CreateInsurerKeyValueStoreDto>,
    })
    async createStore(
        @Body() dto: CreateInsurerKeyValueStoreDto,
    ): Promise<BaseResponse<InsurerKeyValueStore>> {
        const created = await this.keyValueStoreService.createKeyValueStore(dto);
        return ResponseFactory.created(created, 'Key Value Store created successfully');
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get Insurer Key Value Store by ID' })
    @ApiResponse({
        status: 200,
        description: 'Key Value Store retrieved successfully',
        type: BaseResponse<InsurerKeyValueStore>,
    })
    async getById(
        @Param('id') id: string,
    ): Promise<BaseResponse<InsurerKeyValueStore>> {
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
    ): Promise<BaseResponse<InsurerKeyValueStore>> {
        const updated = await this.keyValueStoreService.update({ ...dto, id });
        return ResponseFactory.success(updated, 'Key Value Store updated successfully');
    }


    @Get()
    @ApiOperation({ summary: 'List all Insurer Key Value Store entries with pagination' })
    @ApiResponse({
        status: 200,
        description: 'Key Value Store list retrieved successfully',
        type: BaseResponse,
    })
    async list(
        @Query() query: PaginationDto,
    ): Promise<BaseResponse<any>> {
        const { page = 1, limit = 10 } = query;
        const { items, total, currentPage, totalPages } =
            await this.keyValueStoreService.list({ page, limit });

        return ResponseFactory.success(
            { items, total, page: currentPage, limit, totalPages },
            'Key Value Store list retrieved successfully',
        );
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Delete Insurer Key Value Store by ID' })
    @ApiResponse({
        status: 200,
        description: 'Key Value Store deleted successfully',
        type: BaseResponse<null>,
    })
    async delete(
        @Param('id') id: string,
    ): Promise<BaseResponse<null>> {
        await this.keyValueStoreService.delete(id);
        return ResponseFactory.success(null, 'Key Value Store deleted successfully');
    }
}
