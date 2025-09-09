import { Controller, Get, Post, Put, Delete, Param, Body } from '@nestjs/common';
import { MasterManagementService } from './master-management.service';
import { CreateMakeDto, UpdateMakeDto} from './dtos/motor-make.dto';
import { CreateModelDto, UpdateModelDto} from './dtos/motor-model.dto';
import { CreateVariantDto, UpdateVariantDto } from './dtos/motor-variant.dto';

@Controller('vehicles')
export class MasterManagementController {
  constructor(private readonly vehicleService: MasterManagementService) {}

  // ------------------- Make -------------------
  @Post('make') createMake(@Body() dto: CreateMakeDto) { return this.vehicleService.createMake(dto); }
  @Get('make/:id') getMake(@Param('id') id: string) { return this.vehicleService.getMake(id); }
//   @Get('makes') listMakes() { return this.vehicleService.listMakes(); }
  @Put('make/:id') updateMake(@Param('id') id: string, @Body() dto: UpdateMakeDto) { return this.vehicleService.updateMake({ ...dto, iplMakeId: id }); }
  @Delete('make/:id') deleteMake(@Param('id') id: string) { return this.vehicleService.deleteMake(id); }

  // ------------------- Model -------------------
  @Post('model') createModel(@Body() dto: CreateModelDto) { return this.vehicleService.createModel(dto); }
  @Get('model/:id') getModel(@Param('id') id: string) { return this.vehicleService.getModel(id); }
//   @Get('models') listModels() { return this.vehicleService.listModels(); }
  @Put('model/:id') updateModel(@Param('id') id: string, @Body() dto: UpdateModelDto) { return this.vehicleService.updateModel({ ...dto, iplModelId: id }); }
  @Delete('model/:id') deleteModel(@Param('id') id: string) { return this.vehicleService.deleteModel(id); }

  // ------------------- Variant -------------------
  @Post('variant') createVariant(@Body() dto: CreateVariantDto) { return this.vehicleService.createVariant(dto); }
  @Get('variant/:id') getVariant(@Param('id') id: string) { return this.vehicleService.getVariant(id); }
//   @Get('variants') listVariants() { return this.vehicleService.listVariants(); }
  @Put('variant/:id') updateVariant(@Param('id') id: string, @Body() dto: UpdateVariantDto) { return this.vehicleService.updateVariant({ ...dto, iplVariantId: id }); }
  @Delete('variant/:id') deleteVariant(@Param('id') id: string) { return this.vehicleService.deleteVariant(id); }
}
