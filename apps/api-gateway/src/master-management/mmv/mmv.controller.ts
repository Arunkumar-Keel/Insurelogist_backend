import {
  Controller,
  Get,
  Post,
  Put,
  Param,
  Body,
  Query,
  UseInterceptors,
  UploadedFile,
  Req,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiProperty,
  ApiResponse,
} from "@nestjs/swagger";
import { BaseResponse, ResponseFactory } from "@app/shared";
import { MmvService } from "./mmv.service";
import { CreateMakeDto, ListMakeFilterDto, MakeResponseDto, UpdateMakeDto } from "./dtos/motor-make.dto";
import { CreateModelDto, ListModelFilterDto, UpdateModelDto } from "./dtos/motor-model.dto";
import { CreateVariantDto, ListVariantsDto, UpdateVariantDto } from "./dtos/motor-variant.dto";
import { ParseVehicleResponseDto } from "./dtos/motor-mmv.dto";
import { DeleteDto, PaginationDto } from "@app/shared/dtos/pagination.dto";
import { VehicleModel } from "./interfaces/motor-model.interface";
import { ResponseMessages } from "@app/shared/utils/response-messages";
import { VehicleVariant } from "./interfaces/motor-variant.interface";
import { FileInterceptor } from "@nestjs/platform-express";
import { FileUploadError } from '@app/shared/interfaces/file-upload.interface';
import { RpcException } from "@nestjs/microservices";
import type { Request as ExpressRequest } from 'express';
import { extractMeta } from '@app/shared/utils/request-meta.util';
import { JwtTokenGuard } from "../../auth/guards/jwt-auth.guard";


export class BaseMakeResponse extends BaseResponse<MakeResponseDto> {
  @ApiProperty({ type: MakeResponseDto })
  declare data: MakeResponseDto;
}

@Controller("reference/motor/mmv")
export class MmvController {
  constructor(private readonly mmvService: MmvService) {}

  @ApiBearerAuth("access-token")
  @UseGuards(JwtTokenGuard)
  @Post("/make")
  @ApiOperation({ summary: "Create a new make" })
  @ApiConsumes("multipart/form-data")
  @UseInterceptors(FileInterceptor("logo"))
  @ApiResponse({
    status: 201,
    description: "Make created successfully",
    type: BaseMakeResponse,
  })
  async createMake(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: CreateMakeDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<MakeResponseDto>> {
    const meta = extractMeta(req);
    const make = await this.mmvService.createMake(dto, file, meta);

    if (!make) {
      throw new Error("Failed to create make: response is undefined");
    }

    return ResponseFactory.created(make, "Make created successfully");
  }

  @Get("/make/:id")
  @ApiOperation({ summary: "Get a make by ID" })
  @ApiResponse({
    status: 200,
    description: "Make retrieved successfully",
    type: BaseResponse<CreateMakeDto>,
  })
  async getMake(
    @Param("id") id: string,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<CreateMakeDto>> {
    const meta = extractMeta(req);
    const make = await this.mmvService.getMake(id, meta);
    return ResponseFactory.success(make, "Make retrieved successfully");
  }

  @ApiBearerAuth("access-token")
  @UseGuards(JwtTokenGuard)
  @Put("/make/:id")
  @ApiOperation({ summary: "Update a make by ID" })
  @ApiConsumes("multipart/form-data")
  @UseInterceptors(FileInterceptor("logo"))
  @ApiResponse({
    status: 200,
    description: "Make updated successfully",
    type: BaseResponse<MakeResponseDto>,
  })
  async updateMake(
    @Param("id") id: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: UpdateMakeDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<MakeResponseDto>> {
    try {
      const meta = extractMeta(req);
      const updatedMake = await this.mmvService.updateMake(id, dto, file, meta);

      return ResponseFactory.success(updatedMake, "Make updated successfully");
    } catch (error) {
      if (error instanceof FileUploadError) {
        throw new RpcException({
          message: error.message,
          code: error.code,
          details: error.details,
        });
      }
      throw error;
    }
  }

  @Get("/makes")
  @ApiOperation({ summary: "List all makes" })
  @ApiResponse({
    status: 200,
    description: "Makes retrieved successfully",
    type: BaseResponse<CreateMakeDto[]>,
  })
  async listMakes(@Query() query: ListMakeFilterDto): Promise<
    BaseResponse<{
      items: any[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>
  > {
    const {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;

    const result = await this.mmvService.listMakes({
      page: Number(page),
      limit: Number(limit),
      filters,
      sortBy,
      sortOrder,
      dropdown,
    });

    return ResponseFactory.success(
      {
        items: result.items,
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      },
      ResponseMessages.MAKE.FETCH_SUCCESS,
    );
  }

  @ApiBearerAuth("access-token")
  @UseGuards(JwtTokenGuard)
  @Post("/make-delete")
  @ApiOperation({ summary: "Delete a make by ID" })
  @ApiResponse({
    status: 200,
    description: "Make deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteMake(
    @Body() dto: DeleteDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.mmvService.deleteMake(dto, meta);

    return ResponseFactory.success(null, ResponseMessages.MAKE.DELETE_SUCCESS);
  }

  @ApiBearerAuth("access-token")
  @UseGuards(JwtTokenGuard)
  @Post("/model")
  @ApiOperation({ summary: "Create a new model" })
  @ApiResponse({
    status: 201,
    description: "Model created successfully",
    type: BaseResponse<VehicleModel>,
  })
  async createModel(
    @Body() dto: CreateModelDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<VehicleModel>> {
    const meta = extractMeta(req);
    const model = await this.mmvService.createModel(dto, meta);
    return ResponseFactory.created(
      model,
      ResponseMessages.MODEL.CREATE_SUCCESS,
    );
  }

  @Get("/model/:id")
  @ApiOperation({ summary: "Get a model by ID" })
  @ApiResponse({
    status: 200,
    description: "Model retrieved successfully",
    type: BaseResponse<CreateModelDto>,
  })
  async getModel(
    @Param("id") id: string,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<CreateModelDto>> {
    const meta = extractMeta(req);
    const model = await this.mmvService.getModel(id, meta);
    return ResponseFactory.created(model, ResponseMessages.MODEL.FETCH_SUCCESS);
  }

  @ApiBearerAuth("access-token")
  @UseGuards(JwtTokenGuard)
  @Put("/model/:id")
  @ApiOperation({ summary: "Update a model by ID" })
  @ApiResponse({
    status: 200,
    description: "Model updated successfully",
    type: BaseResponse<CreateModelDto>,
  })
  async updateModel(
    @Param("id") id: string,
    @Body() dto: UpdateModelDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<CreateModelDto>> {
    const meta = extractMeta(req);
    const updatedModel = await this.mmvService.updateModel(
      {
        ...dto,
        id,
      },
      meta,
    );
    return ResponseFactory.success(updatedModel, "Model updated successfully");
  }

  @Get("/models")
  @ApiOperation({ summary: "List all models" })
  @ApiResponse({
    status: 200,
    description: "Models retrieved successfully",
    type: BaseResponse<CreateModelDto[]>,
  })
  @Get()
  async listModels(@Query() query: ListModelFilterDto): Promise<
    BaseResponse<{
      items: any[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>
  > {
    const {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;

    // Call the service like listMakes
    const result = await this.mmvService.listModels({
      page: Number(page),
      limit: Number(limit),
      filters,
      sortBy,
      sortOrder,
      dropdown,
    });

    return ResponseFactory.success(
      {
        items: result.items,
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      },
      ResponseMessages.MODEL.FETCH_SUCCESS,
    );
  }

  @ApiBearerAuth("access-token")
  @UseGuards(JwtTokenGuard)
  @Post("/model-delete")
  @ApiOperation({ summary: "Delete a model by ID" })
  @ApiResponse({
    status: 200,
    description: "Model deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteModel(
    @Body() dto: DeleteDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.mmvService.deleteModel(dto, meta);
    return ResponseFactory.created(null, ResponseMessages.MODEL.DELETE_SUCCESS);
  }

  // ------------------- VARIANT -------------------
  @ApiBearerAuth("access-token")
  @UseGuards(JwtTokenGuard)
  @Post("/variant")
  @ApiOperation({ summary: "Create a new variant" })
  @ApiResponse({
    status: 201,
    description: ResponseMessages.VARIANT.CREATE_SUCCESS, // use ResponseMessages
    type: BaseResponse<VehicleVariant>, // correct type
  })
  async createVariant(
    @Body() dto: CreateVariantDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<VehicleVariant>> {
    const meta = extractMeta(req);
    const variant = await this.mmvService.createVariant(dto, meta);
    return ResponseFactory.created(
      variant,
      ResponseMessages.VARIANT.CREATE_SUCCESS,
    );
  }

  @Get("/variant/:id")
  @ApiOperation({ summary: "Get a variant by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.VARIANT.FETCH_SUCCESS,
    type: BaseResponse<VehicleVariant>,
  })
  async getVariant(
    @Param("id") id: string,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<VehicleVariant>> {
    const meta = extractMeta(req);
    const variant = await this.mmvService.getVariant(id, meta);
    return ResponseFactory.success(
      variant,
      ResponseMessages.VARIANT.FETCH_SUCCESS,
    );
  }

  @ApiBearerAuth("access-token")
  @UseGuards(JwtTokenGuard)
  @Put("/variant/:id")
  @ApiOperation({ summary: "Update a variant by ID" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.VARIANT.UPDATE_SUCCESS,
    type: BaseResponse<VehicleVariant>,
  })
  async updateVariant(
    @Param("id") id: string,
    @Body() dto: UpdateVariantDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<VehicleVariant>> {
    const meta = extractMeta(req);
    const updatedVariant = await this.mmvService.updateVariant(
      { id, ...dto },
      meta,
    );
    return ResponseFactory.success(
      updatedVariant,
      ResponseMessages.VARIANT.UPDATE_SUCCESS,
    );
  }
  @Get("/variants")
  @ApiOperation({ summary: "List all variants" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.VARIANT.FETCH_SUCCESS,
    type: BaseResponse<VehicleVariant[]>,
  })
  async listVariants(@Query() query: ListVariantsDto): Promise<
    BaseResponse<{
      items: any[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>
  > {
    const {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;

    // Call the service like listMakes
    const result = await this.mmvService.listVariants({
      page: Number(page),
      limit: Number(limit),
      sortBy,
      sortOrder,
      dropdown,
      ...filters,
    });

    return ResponseFactory.success(
      {
        items: result.items,
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      },
      ResponseMessages.MODEL.FETCH_SUCCESS,
    );
  }

  @ApiBearerAuth("access-token")
  @UseGuards(JwtTokenGuard)
  @Post("/variant-delete")
  @ApiOperation({ summary: "Delete variants by IDs" })
  @ApiResponse({
    status: 200,
    description: ResponseMessages.VARIANT.DELETE_SUCCESS,
    type: BaseResponse<null>,
  })
  async deleteVariant(
    @Body() dto: DeleteDto,
    @Req() req: ExpressRequest,
  ): Promise<BaseResponse<null>> {
    const meta = extractMeta(req);
    await this.mmvService.deleteVariant(dto, meta);
    return ResponseFactory.success(
      null,
      ResponseMessages.VARIANT.DELETE_SUCCESS,
    );
  }

  @Get("parse")
  @ApiOperation({
    summary: "Parse full vehicle string into make, model, variant",
  })
  @ApiResponse({ status: 200, type: BaseResponse<ParseVehicleResponseDto> })
  async parse(
    @Query("query") query: string,
    @Query("top_k") topK?: string,
  ): Promise<BaseResponse<ParseVehicleResponseDto>> {
    const top_k_number = topK ? parseInt(topK, 10) : 1;

    const response: ParseVehicleResponseDto =
      await this.mmvService.parseVehicle(query, top_k_number);

    return ResponseFactory.success(response, "Vehicle parsed successfully");
  }
}
