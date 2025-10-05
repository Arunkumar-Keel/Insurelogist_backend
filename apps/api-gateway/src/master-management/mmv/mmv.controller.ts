import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  UseInterceptors,
  UploadedFile,
} from "@nestjs/common";
import {
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiProperty,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { BaseResponse, ResponseFactory } from "@app/shared";
import { MmvService } from "./mmv.service";
import { CreateMakeDto, MakeResponseDto, UpdateMakeDto } from "./dtos/motor-make.dto";
import { CreateModelDto, UpdateModelDto } from "./dtos/motor-model.dto";
import { CreateVariantDto, UpdateVariantDto } from "./dtos/motor-variant.dto";
import { ParseVehicleResponseDto } from "./dtos/motor-mmv.dto";

export class BaseMakeResponse extends BaseResponse<MakeResponseDto> {
  @ApiProperty({ type: MakeResponseDto })
  declare data: MakeResponseDto;
}

@Controller("reference/motor/mmv")
export class MmvController {
  constructor(private readonly mmvService: MmvService) {}

  @Post("/make")
  @ApiOperation({ summary: "Create a new make" })
  @ApiResponse({
    status: 201,
    description: "Make created successfully",
    type: BaseMakeResponse,
  })
  async createMake(
    @Body() dto: CreateMakeDto
  ): Promise<BaseResponse<MakeResponseDto>> {
    const make = await this.mmvService.createMake(dto);
    const response: MakeResponseDto = {
      id: make.id,
      iplMakeId: make.iplMakeId,
      name: make.name,
      // logo: make.logo,
      active: make.active,
      createdAt: make.createdAt,
      updatedAt: make.updatedAt,
    };
    return ResponseFactory.created(response, "Make created successfully");
  }

  @Get("/make/:iplMakeId")
  @ApiOperation({ summary: "Get a make by ID" })
  @ApiResponse({
    status: 200,
    description: "Make retrieved successfully",
    type: BaseResponse<CreateMakeDto>,
  })
  async getMake(
    @Param("iplMakeId") iplMakeId: string
  ): Promise<BaseResponse<CreateMakeDto>> {
    const make = await this.mmvService.getMake(iplMakeId);
    return ResponseFactory.success(make, "Make retrieved successfully");
  }

  @Put("/make/:iplMakeId")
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
    const updatedMake = await this.mmvService.updateMake({
      ...dto,
      iplMakeId: iplMakeId,
    });

    return ResponseFactory.success(updatedMake, "Make updated successfully");
  }

  @Get("/makes")
  @ApiOperation({ summary: "List all makes" })
  @ApiResponse({
    status: 200,
    description: "Makes retrieved successfully",
    type: BaseResponse<CreateMakeDto[]>,
  })
  async listMakes(): Promise<BaseResponse<CreateMakeDto[]>> {
    const makes = await this.mmvService.listMakes();

    return ResponseFactory.success(makes, "Makes retrieved successfully");
  }

  @Delete("/make/:iplMakeId")
  @ApiOperation({ summary: "Delete a make by ID" })
  @ApiResponse({
    status: 200,
    description: "Make deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteMake(
    @Param("iplMakeId") iplMakeId: string
  ): Promise<BaseResponse<null>> {
    const deleted = await this.mmvService.deleteMake(iplMakeId);

    return ResponseFactory.success(null, "Make deleted successfully");
  }

  @Post("/model")
  @ApiOperation({ summary: "Create a new model" })
  @ApiResponse({
    status: 201,
    description: "Model created successfully",
    type: BaseResponse<CreateModelDto>,
  })
  async createModel(
    @Body() dto: CreateModelDto
  ): Promise<BaseResponse<CreateModelDto>> {
    const model = await this.mmvService.createModel(dto);
    return ResponseFactory.created(model, "Model created successfully");
  }

  @Get("/model/:iplModelId")
  @ApiOperation({ summary: "Get a model by ID" })
  @ApiResponse({
    status: 200,
    description: "Model retrieved successfully",
    type: BaseResponse<CreateModelDto>,
  })
  async getModel(
    @Param("iplModelId") iplModelId: string
  ): Promise<BaseResponse<CreateModelDto>> {
    const model = await this.mmvService.getModel(iplModelId);
    return ResponseFactory.success(model, "Model retrieved successfully");
  }

  @Put("/model/:iplModelId")
  @ApiOperation({ summary: "Update a model by ID" })
  @ApiResponse({
    status: 200,
    description: "Model updated successfully",
    type: BaseResponse<CreateModelDto>,
  })
  async updateModel(
    @Param("iplModelId") iplModelId: string,
    @Body() dto: UpdateModelDto
  ): Promise<BaseResponse<CreateModelDto>> {
    const updatedModel = await this.mmvService.updateModel({
      ...dto,
      iplModelId,
    });
    return ResponseFactory.success(updatedModel, "Model updated successfully");
  }

  @Get("/models")
  @ApiOperation({ summary: "List all models" })
  @ApiResponse({
    status: 200,
    description: "Models retrieved successfully",
    type: BaseResponse<CreateModelDto[]>,
  })
  async listModels(): Promise<BaseResponse<CreateModelDto[]>> {
    const models = await this.mmvService.listModels();
    return ResponseFactory.success(models, "Models retrieved successfully");
  }

  @Delete("/model/:iplModelId")
  @ApiOperation({ summary: "Delete a model by ID" })
  @ApiResponse({
    status: 200,
    description: "Model deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteModel(
    @Param("iplModelId") iplModelId: string
  ): Promise<BaseResponse<null>> {
    await this.mmvService.deleteModel(iplModelId);
    return ResponseFactory.success(null, "Model deleted successfully");
  }

  // ------------------- VARIANT -------------------
  @Post("/variant")
  @ApiOperation({ summary: "Create a new variant" })
  @ApiResponse({
    status: 201,
    description: "Variant created successfully",
    type: BaseResponse<CreateVariantDto>,
  })
  async createVariant(
    @Body() dto: CreateVariantDto
  ): Promise<BaseResponse<CreateVariantDto>> {
    const variant = await this.mmvService.createVariant(dto);
    return ResponseFactory.created(variant, "Variant created successfully");
  }

  @Get("/variant/:iplVariantId")
  @ApiOperation({ summary: "Get a variant by ID" })
  @ApiResponse({
    status: 200,
    description: "Variant retrieved successfully",
    type: BaseResponse<CreateVariantDto>,
  })
  async getVariant(
    @Param("iplVariantId") iplVariantId: string
  ): Promise<BaseResponse<CreateVariantDto>> {
    const variant = await this.mmvService.getVariant(iplVariantId);
    return ResponseFactory.success(variant, "Variant retrieved successfully");
  }

  @Put("/variant/:iplVariantId")
  @ApiOperation({ summary: "Update a variant by ID" })
  @ApiResponse({
    status: 200,
    description: "Variant updated successfully",
    type: BaseResponse<CreateVariantDto>,
  })
  async updateVariant(
    @Param("iplVariantId") iplVariantId: string,
    @Body() dto: UpdateVariantDto
  ): Promise<BaseResponse<CreateVariantDto>> {
    const updatedVariant = await this.mmvService.updateVariant({
      ...dto,
      iplVariantId,
    });
    return ResponseFactory.success(
      updatedVariant,
      "Variant updated successfully"
    );
  }

  @Get("/variants")
  @ApiOperation({ summary: "List all variants" })
  @ApiResponse({
    status: 200,
    description: "Variants retrieved successfully",
    type: BaseResponse<CreateVariantDto[]>,
  })
  async listVariants(): Promise<BaseResponse<CreateVariantDto[]>> {
    const variants = await this.mmvService.listVariants();
    return ResponseFactory.success(variants, "Variants retrieved successfully");
  }

  @Delete("/variant/:iplVariantId")
  @ApiOperation({ summary: "Delete a variant by ID" })
  @ApiResponse({
    status: 200,
    description: "Variant deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteVariant(
    @Param("iplVariantId") iplVariantId: string
  ): Promise<BaseResponse<null>> {
    await this.mmvService.deleteVariant(iplVariantId);
    return ResponseFactory.success(null, "Variant deleted successfully");
  }

  @Get("parse")
  @ApiOperation({
    summary: "Parse full vehicle string into make, model, variant",
  })
  @ApiResponse({ status: 200, type: BaseResponse<ParseVehicleResponseDto> })
  async parse(
    @Query("query") query: string,
    @Query("top_k") topK?: string
  ): Promise<BaseResponse<ParseVehicleResponseDto>> {
    const top_k_number = topK ? parseInt(topK, 10) : 1;

    const response: ParseVehicleResponseDto =
      await this.mmvService.parseVehicle(query, top_k_number);

    console.log("Parsed Vehicle Response:", response);

    return ResponseFactory.success(response, "Vehicle parsed successfully");
  }
}
