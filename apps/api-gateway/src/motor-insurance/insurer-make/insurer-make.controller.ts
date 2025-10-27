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
  Query
} from '@nestjs/common';
import {
  ApiOperation,
  ApiResponse,
  ApiTags
} from '@nestjs/swagger';
import { PaginationDto } from '../../master-management/dtos/pagination.dto';
import { InsurerMakeInterface } from '../interfaces/insurer-make.interface';
import { CreateInsurerMakeDto, DeleteInsMakeDto, UpdateInsurerMakeDto } from '../dtos/insurer-make.dto';
import { InsMakeService } from './insurer-make.service';

@ApiTags("Insurer-Vehicle-Make")
@Controller('reference/motor/insurer/make')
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
  ): Promise<BaseResponse<InsurerMakeInterface>> {
    const created = await this.insMakeService.createInsMake(dto);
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
  ): Promise<BaseResponse<InsurerMakeInterface>> {
    const bankBranch = await this.insMakeService.findById(id);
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
  ): Promise<BaseResponse<InsurerMakeInterface>> {
    const updated = await this.insMakeService.update({ ...dto, id });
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
  ): Promise<BaseResponse<null>> {
    await this.insMakeService.delete(body.ids);
    return ResponseFactory.success(null, 'Insurer vehicle make deleted successfully');
  }
}
