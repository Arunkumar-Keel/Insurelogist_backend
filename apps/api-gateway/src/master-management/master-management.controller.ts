import { Controller, Get, Post, Put, Delete, Param, Body, Query } from '@nestjs/common';
import { MasterManagementService } from './master-management.service';
import { CreateMakeDto, UpdateMakeDto} from './dtos/motor-make.dto';
import { CreateModelDto, UpdateModelDto} from './dtos/motor-model.dto';
import { CreateVariantDto, UpdateVariantDto } from './dtos/motor-variant.dto';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ParseVehicleResponseDto } from './dtos/motor-mmv.dto';

@ApiTags("Master Management")
@Controller("reference")
export class MasterManagementController {
  constructor(private readonly vehicleService: MasterManagementService) {}

  @Post("motor/make")
  @ApiOperation({ summary: "Create a new make" })
  @ApiResponse({
    status: 201,
    description: "Make created successfully",
    type: BaseResponse<CreateMakeDto>,
  })
  async createMake(
    @Body() dto: CreateMakeDto
  ): Promise<BaseResponse<CreateMakeDto>> {
    const make = await this.vehicleService.createMake(dto);
    return ResponseFactory.created(make, "Make created successfully");
  }

  @Get("motor/make/:iplMakeId")
  @ApiOperation({ summary: "Get a make by ID" })
  @ApiResponse({
    status: 200,
    description: "Make retrieved successfully",
    type: BaseResponse<CreateMakeDto>,
  })
  async getMake(
    @Param("iplMakeId") iplMakeId: string
  ): Promise<BaseResponse<CreateMakeDto>> {
    const make = await this.vehicleService.getMake(iplMakeId);
    return ResponseFactory.success(make, "Make retrieved successfully");
  }
  
  @Put("motor/make/:iplMakeId")
  @ApiOperation({ summary: "Update a make by ID" })
  @ApiResponse({
    status: 200,
    description: "Make updated successfully",
    type: BaseResponse<CreateMakeDto>,
  })
  async updateMake(
    @Param("iplMakeId") iplMakeId: string,
    @Body() dto: UpdateMakeDto
  ): Promise<BaseResponse<CreateMakeDto>> {    
      const updatedMake = await this.vehicleService.updateMake({
        ...dto,
        iplMakeId: iplMakeId,
      });

      return ResponseFactory.success(updatedMake, "Make updated successfully");          
  }

  @Get("motor/makes")
  @ApiOperation({ summary: "List all makes" })
  @ApiResponse({
    status: 200,
    description: "Makes retrieved successfully",
    type: BaseResponse<CreateMakeDto[]>,
  })
  async listMakes(): Promise<BaseResponse<CreateMakeDto[]>> {
    const makes = await this.vehicleService.listMakes();

    return ResponseFactory.success(makes, "Makes retrieved successfully");
  }


  @Delete("motor/make/:iplMakeId")
  @ApiOperation({ summary: "Delete a make by ID" })
  @ApiResponse({
    status: 200,
    description: "Make deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteMake(@Param(":iplMakeId") iplMakeId: string): Promise<BaseResponse<null>> {
    const deleted = await this.vehicleService.deleteMake(iplMakeId);

    return ResponseFactory.success(null, "Make deleted successfully");
  }
  
  @Post("motor/model")
  @ApiOperation({ summary: "Create a new model" })
  @ApiResponse({ status: 201, description: "Model created successfully", type: BaseResponse<CreateModelDto> })
  async createModel(@Body() dto: CreateModelDto): Promise<BaseResponse<CreateModelDto>> {
    const model = await this.vehicleService.createModel(dto);
    return ResponseFactory.created(model, "Model created successfully");
  }

  @Get("motor/model/:iplModelId")
  @ApiOperation({ summary: "Get a model by ID" })
  @ApiResponse({ status: 200, description: "Model retrieved successfully", type: BaseResponse<CreateModelDto> })
  async getModel(@Param("iplModelId") iplModelId: string): Promise<BaseResponse<CreateModelDto>> {
    const model = await this.vehicleService.getModel(iplModelId);
    return ResponseFactory.success(model, "Model retrieved successfully");
  }

  @Put("motor/model/:iplModelId")
  @ApiOperation({ summary: "Update a model by ID" })
  @ApiResponse({ status: 200, description: "Model updated successfully", type: BaseResponse<CreateModelDto> })
  async updateModel(@Param("iplModelId") iplModelId: string, @Body() dto: UpdateModelDto): Promise<BaseResponse<CreateModelDto>> {
    const updatedModel = await this.vehicleService.updateModel({ ...dto, iplModelId });
    return ResponseFactory.success(updatedModel, "Model updated successfully");
  }

  @Get("motor/models")
  @ApiOperation({ summary: "List all models" })
  @ApiResponse({ status: 200, description: "Models retrieved successfully", type: BaseResponse<CreateModelDto[]> })
  async listModels(): Promise<BaseResponse<CreateModelDto[]>> {
    const models = await this.vehicleService.listModels();
    return ResponseFactory.success(models, "Models retrieved successfully");
  }

  @Delete("motor/model/:iplModelId")
  @ApiOperation({ summary: "Delete a model by ID" })
  @ApiResponse({ status: 200, description: "Model deleted successfully", type: BaseResponse<null> })
  async deleteModel(@Param("iplModelId") iplModelId: string): Promise<BaseResponse<null>> {
    await this.vehicleService.deleteModel(iplModelId);
    return ResponseFactory.success(null, "Model deleted successfully");
  }

  // ------------------- VARIANT -------------------
  @Post("motor/variant")
  @ApiOperation({ summary: "Create a new variant" })
  @ApiResponse({ status: 201, description: "Variant created successfully", type: BaseResponse<CreateVariantDto> })
  async createVariant(@Body() dto: CreateVariantDto): Promise<BaseResponse<CreateVariantDto>> {
    const variant = await this.vehicleService.createVariant(dto);
    return ResponseFactory.created(variant, "Variant created successfully");
  }

  @Get("motor/variant/:iplVariantId")
  @ApiOperation({ summary: "Get a variant by ID" })
  @ApiResponse({ status: 200, description: "Variant retrieved successfully", type: BaseResponse<CreateVariantDto> })
  async getVariant(@Param("iplVariantId") iplVariantId: string): Promise<BaseResponse<CreateVariantDto>> {
    const variant = await this.vehicleService.getVariant(iplVariantId);
    return ResponseFactory.success(variant, "Variant retrieved successfully");
  }

  @Put("motor/variant/:iplVariantId")
  @ApiOperation({ summary: "Update a variant by ID" })
  @ApiResponse({ status: 200, description: "Variant updated successfully", type: BaseResponse<CreateVariantDto> })
  async updateVariant(@Param("iplVariantId") iplVariantId: string, @Body() dto: UpdateVariantDto): Promise<BaseResponse<CreateVariantDto>> {
    const updatedVariant = await this.vehicleService.updateVariant({ ...dto, iplVariantId });
    return ResponseFactory.success(updatedVariant, "Variant updated successfully");
  }

  @Get("motor/variants")
  @ApiOperation({ summary: "List all variants" })
  @ApiResponse({ status: 200, description: "Variants retrieved successfully", type: BaseResponse<CreateVariantDto[]> })
  async listVariants(): Promise<BaseResponse<CreateVariantDto[]>> {
    const variants = await this.vehicleService.listVariants();
    return ResponseFactory.success(variants, "Variants retrieved successfully");
  }

  @Delete("motor/variant/:iplVariantId")
  @ApiOperation({ summary: "Delete a variant by ID" })
  @ApiResponse({ status: 200, description: "Variant deleted successfully", type: BaseResponse<null> })
  async deleteVariant(@Param("iplVariantId") iplVariantId: string): Promise<BaseResponse<null>> {
    await this.vehicleService.deleteVariant(iplVariantId);
    return ResponseFactory.success(null, "Variant deleted successfully");
  }

  @Get('parse')
  @ApiOperation({ summary: 'Parse full vehicle string into make, model, variant' })
  @ApiResponse({ status: 200, type: BaseResponse<ParseVehicleResponseDto> })
  async parse(
    @Query('query') query: string,
    @Query('top_k') topK?: string,
  ): Promise<BaseResponse<ParseVehicleResponseDto>> {
    const top_k_number = topK ? parseInt(topK, 10) : 1;
    
    const response: ParseVehicleResponseDto = await this.vehicleService.parseVehicle(query, top_k_number);

    console.log('Parsed Vehicle Response:', response);

    return ResponseFactory.success(response, "Vehicle parsed successfully");
  }

}
