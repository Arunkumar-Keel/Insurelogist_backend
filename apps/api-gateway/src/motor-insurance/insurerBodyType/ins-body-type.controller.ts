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
import { InsVehBodyTypeService } from './ins-body-type.service';
import {
  CreateInsVehBodyTypeDto,
  DeleteInsVehBodyTypeDto,
  UpdateInsVehBodyTypeDto,
} from '../dtos/insurer-body-type.dto';
import { VehicleBodyTypeInterface } from '../interfaces/insurer-vech-body-type.interface';

@ApiTags('Insurer-Vehicle-Body-Type')
@Controller('reference/motor/insurer/body-type')
export class InsVehBodyTypeController {
  constructor(private readonly insVehBodytypeService: InsVehBodyTypeService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new Insurer Vehicle body type entry' })
  @ApiResponse({
    status: 201,
    description: 'Insurer Vehicle body type created successfully',
    type: BaseResponse<CreateInsVehBodyTypeDto>,
  })
  async create(
    @Body() dto: CreateInsVehBodyTypeDto,
  ): Promise<BaseResponse<VehicleBodyTypeInterface>> {
    const created = await this.insVehBodytypeService.createInsVehBodyType(dto);
    return ResponseFactory.created(created, 'Insurer Vehicle body type created successfully');
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get Insurer Vehicle body type by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Vehicle body type retrieved successfully',
    type: BaseResponse<VehicleBodyTypeInterface>,
  })
  async getById(@Param('id') id: string): Promise<BaseResponse<VehicleBodyTypeInterface>> {
    const bodyType = await this.insVehBodytypeService.findById(id);
    return ResponseFactory.success(bodyType, 'Insurer Vehicle body type retrieved successfully');
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update Insurer Vehicle body type by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Vehicle body type updated successfully',
    type: BaseResponse<UpdateInsVehBodyTypeDto>,
  })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateInsVehBodyTypeDto,
  ): Promise<BaseResponse<VehicleBodyTypeInterface>> {
    const updated = await this.insVehBodytypeService.update({ ...dto, id });
    return ResponseFactory.success(updated, 'Insurer Vehicle body type updated successfully');
  }

  @Get()
  @ApiOperation({ summary: 'List all Insurer Vehicle body type entries with pagination' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Vehicle body type list retrieved successfully',
    type: BaseResponse,
  })
  async list(@Query() query: PaginationDto): Promise<BaseResponse<any>> {
    const { page = 1, limit = 10, ...filters } = query;
    const { items, total, currentPage, totalPages } =
      await this.insVehBodytypeService.list({ page, limit, ...filters });

    return ResponseFactory.success(
      { items, total, page: currentPage, limit, totalPages },
      'Insurer Vehicle body type list retrieved successfully',
    );
  }

   @Post('delete')
  @ApiOperation({ summary: 'Delete one or more Insurer Vehicle body types' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Vehicle body type(s) deleted successfully',
    type: BaseResponse<null>,
  })
  async delete(@Body() body: DeleteInsVehBodyTypeDto): Promise<BaseResponse<null>> {
    await this.insVehBodytypeService.delete(body.ids);
    return ResponseFactory.success(null, 'Insurer Vehicle body type(s) deleted successfully');
  }
}
