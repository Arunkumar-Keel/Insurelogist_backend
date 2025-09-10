import { Controller, Get, Post, Put, Delete, Param, Body } from '@nestjs/common';
import { MasterManagementService } from './master-management.service';
import { CreateMakeDto, UpdateMakeDto} from './dtos/motor-make.dto';
import { CreateModelDto, UpdateModelDto} from './dtos/motor-model.dto';
import { CreateVariantDto, UpdateVariantDto } from './dtos/motor-variant.dto';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

@ApiTags("Master Management")
@Controller('reference')
export class MasterManagementController {
  constructor(private readonly vehicleService: MasterManagementService) {}
  
@Post('make')
  @ApiOperation({ summary: 'Create a new make' })
  @ApiResponse({
    status: 201,
    description: 'Make created successfully',
    type: BaseResponse<CreateMakeDto>,
  })
  async createMake(
    @Body() dto: CreateMakeDto
  ): Promise<BaseResponse<CreateMakeDto>> {
    const make = await this.vehicleService.createMake(dto);
    return ResponseFactory.created(make, 'Make created successfully');
  }

  @Get('motor/make/:id') getMake(@Param('id') id: string) { return this.vehicleService.getMake(id); }
//   @Get('makes') listMakes() { return this.vehicleService.listMakes(); }
  @Put('motor/make/:id') updateMake(@Param('id') id: string, @Body() dto: UpdateMakeDto) { return this.vehicleService.updateMake({ ...dto, iplMakeId: id }); }
  @Delete('motor/make/:id') deleteMake(@Param('id') id: string) { return this.vehicleService.deleteMake(id); }

  @Post('motor/model') createModel(@Body() dto: CreateModelDto) { return this.vehicleService.createModel(dto); }
  @Get('motor/model/:id') getModel(@Param('id') id: string) { return this.vehicleService.getModel(id); }
//   @Get('models') listModels() { return this.vehicleService.listModels(); }
  @Put('motor/model/:id') updateModel(@Param('id') id: string, @Body() dto: UpdateModelDto) { return this.vehicleService.updateModel({ ...dto, iplModelId: id }); }
  @Delete('motor/model/:id') deleteModel(@Param('id') id: string) { return this.vehicleService.deleteModel(id); }

  @Post('motor/variant') createVariant(@Body() dto: CreateVariantDto) { return this.vehicleService.createVariant(dto); }
  @Get('motor/variant/:id') getVariant(@Param('id') id: string) { return this.vehicleService.getVariant(id); }
//   @Get('variants') listVariants() { return this.vehicleService.listVariants(); }
  @Put('motor/variant/:id') updateVariant(@Param('id') id: string, @Body() dto: UpdateVariantDto) { return this.vehicleService.updateVariant({ ...dto, iplVariantId: id }); }
  @Delete('motor/variant/:id') deleteVariant(@Param('id') id: string) { return this.vehicleService.deleteVariant(id); }
}
