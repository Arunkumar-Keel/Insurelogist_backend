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
import { InsVehBodyStyleService } from './ins-veh-body-style.service';
import { CreateInsVehBodyStyleDto, DeleteInsVehBodyStyleDto, insurerBodyStyleList, UpdateInsVehBodyStyleDto } from '../dtos/insurer-body-style.dto';
import { VehicleBodyStyleInterface } from '../interfaces/insuer-veh-body-style.interface';

@ApiTags("Insurer-Vehicle-Body-style")
@Controller('reference/motor/insurer/body-style')
export class InsVehBodyStyleController {
  constructor(private readonly insVehBodyStyleService: InsVehBodyStyleService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new Insurer Vehicle body style entry' })
  @ApiResponse({
    status: 201,
    description: 'Insurer Vehicle body style created successfully',
    type: BaseResponse<CreateInsVehBodyStyleDto>,
  })
  async create(
    @Body() dto: CreateInsVehBodyStyleDto,
  ): Promise<BaseResponse<VehicleBodyStyleInterface>> {
    const created = await this.insVehBodyStyleService.createInsVehBodyStyle(dto);
    return ResponseFactory.created(created, 'Insurer Vehicle body style created successfully');
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get Insurer Vehicle body style by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Vehicle body style retrieved successfully',
    type: BaseResponse<VehicleBodyStyleInterface>,
  })
  async getById(
    @Param('id') id: string,
  ): Promise<BaseResponse<VehicleBodyStyleInterface>> {
    const BodyType = await this.insVehBodyStyleService.findById(id);
    return ResponseFactory.success(BodyType, 'Insurer Vehicle body style retrieved successfully');
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update Insurer Vehicle body style by ID' })
  @ApiResponse({
    status: 200,
    description: 'Insurer vehivle body style updated successfully',
    type: BaseResponse<UpdateInsVehBodyStyleDto>,
  })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateInsVehBodyStyleDto,
  ): Promise<BaseResponse<VehicleBodyStyleInterface>> {
    const updated = await this.insVehBodyStyleService.update({ ...dto, id });
    return ResponseFactory.success(updated, 'Insurer Vehicle body style updated successfully');
  }

  @Get()
  @ApiOperation({ summary: 'List all Insurer Vehicle body style entries with pagination' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Vehicle body style list retrieved successfully',
    type: BaseResponse,
  })
  async list(
    @Query() query: insurerBodyStyleList,
  ): Promise<BaseResponse<any>> {
    const { page = 1, limit = 10, ...filters } = query;
    const { items, total, currentPage, totalPages } =
      await this.insVehBodyStyleService.list({ page, limit ,  ...filters});

    return ResponseFactory.success(
      { items, total, page: currentPage, limit, totalPages },
      'Insurer Vehicle body style list retrieved successfully',
    );
  }

  @Post('delete')
  @ApiOperation({ summary: 'Delete one or more Insurer Vehicle body Style' })
  @ApiResponse({
    status: 200,
    description: 'Insurer Vehicle body style deleted successfully',
    type: BaseResponse<null>,
  })
  async delete(
    @Body() body: DeleteInsVehBodyStyleDto
  ): Promise<BaseResponse<null>> {
    await this.insVehBodyStyleService.delete(body.ids);
    return ResponseFactory.success(null, 'Insurer Vehicle body style deleted successfully');
  }
}
