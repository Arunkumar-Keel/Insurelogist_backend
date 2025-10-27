import {
  BaseResponse,
  ResponseFactory
} from '@app/shared';
import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query
} from '@nestjs/common';
import {
  ApiOperation,
  ApiResponse,
  ApiTags
} from '@nestjs/swagger';
import { PaginationDto } from '../../master-management/dtos/pagination.dto';
import { InsurerBankService } from './insurer-bank.service';
import { CreateInsurerBankDto, DeleteInsBankDto, UpdateInsurerBankDto } from '../dtos/insurer-bank.dto';
import { InsurerBankInterface } from '../interfaces/insurer-bank.interface';

@ApiTags("Insurer-Bank")
@Controller('reference/motor/insurer/bank')
export class InsurerBankController {
  constructor(private readonly bankService: InsurerBankService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new Insurer Bank entry' })
  @ApiResponse({
    status: 201,
    description: 'Insurer Bank created successfully',
    type: BaseResponse<CreateInsurerBankDto>,
  })
  async create(
    @Body() dto: CreateInsurerBankDto,
  ): Promise<BaseResponse<InsurerBankInterface>> {
    const created = await this.bankService.createBank(dto);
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
  ): Promise<BaseResponse<InsurerBankInterface>> {
    const bank = await this.bankService.findById(id);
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
  ): Promise<BaseResponse<InsurerBankInterface>> {
    const updated = await this.bankService.update({ ...dto, id });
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
    @Query() query: PaginationDto,
  ): Promise<BaseResponse<any>> {
    const { page = 1, limit = 10, ...filters } = query;
    const { items, total, currentPage, totalPages } =
      await this.bankService.list({ page, limit ,  ...filters});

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
  ): Promise<BaseResponse<null>> {
    await this.bankService.delete(body.ids);
    return ResponseFactory.success(null, 'Insurer Bank deleted successfully');
  }
}
