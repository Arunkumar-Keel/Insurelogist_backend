import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseInterceptors, UploadedFile } from '@nestjs/common';
import { MasterManagementService } from './master-management.service';
import { CreateMakeDto, UpdateMakeDto } from './dtos/motor-make.dto';
import { CreateModelDto, UpdateModelDto } from './dtos/motor-model.dto';
import { CreateVariantDto, UpdateVariantDto } from './dtos/motor-variant.dto';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { ApiBody, ApiConsumes, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ParseVehicleResponseDto } from './dtos/motor-mmv.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { PaginationDto } from './dtos/pagination.dto';
import { CreateBodyTypeDto, UpdateBodyTypeDto } from './dtos/motor-body-type.dto';
import { CreateBodyStyleDto, UpdateBodyStyleDto } from './dtos/motor-body-style.dto';
import { CreateInsurerDto, UpdateInsurerDto } from './dtos/insurer-master.dto';
import { insurerMaster } from './interfaces/insurer-master.interface';
import { CreateKeyValueCategoryDto, ListCategoryFilterDto, UpdateKeyValueCategoryDto } from './dtos/motor-key-value.category.dto';
import { KeyValueStore } from './interfaces/motor-key-value-store.interface';
import { CreateKeyValueStoreDto, ListKeyValueStoreDto, SearchCategoryDto, UpdateKeyValueStoreDto } from './dtos/motor-key-value-store.dto';

import { CreateGeneralCountryDto, ListGeneralCountryDto, SearchGeneralCountryDto, UpdateGeneralCountryDto } from './dtos/motor-general-store.dto';
import { CountryValue } from './interfaces/motor-general-country.interface';
import { CreateGeneralStateDto, ListGeneralStateDto, SearchGeneralStateDto, UpdateGeneralStateDto } from './dtos/motor-general-state.dto';
import { StateValue } from './interfaces/motor-general-state.interface';
import { CreateGeneralDistrictDto, ListGeneralDistrictDto, SearchDistrictDto, UpdateGeneralDistrictDto } from './dtos/motor-general-district.dto';
import { CreateGeneralPincodeDto, ListGeneralPincodeDto, SearchGeneralPincodeDto, UpdateGeneralPincodeDto } from './dtos/motor-general-pincode.dto';
import { GeneralPincodeValue } from './interfaces/motor-general-pincode.interface';
import { CityValue } from './interfaces/motor-general-city.interface';
import { CreateGeneralCityDto, ListGeneralCityDto, SearchGeneralCityDto, UpdateGeneralCityDto } from './dtos/motor-general-city.dto';
import { CreateRTODto, ListRTODto, SearchGeneralRTODto, UpdateRTODto } from './dtos/motor-rto.dto';
import { RTOValue } from './interfaces/motor-rto.interface';
import { CreateGeneralKeyValueCategoryDto, ListGeneralKeyValueCategoryFilterDto, UpdateGeneralKeyValueCategoryDto } from './dtos/motor-general-key-value-category.dto';
import { CreateGeneralKeyValueStoreDto, ListGeneralKeyValueStoreDto, SearchGeneralKeyValueStoreDto, UpdateGeneralKeyValueStoreDto } from './dtos/general-key-value-store.dto';
import { GeneralKeyValueStore } from './interfaces/general-key-value-store.interface';
import { GeneralDistrict } from './interfaces/motor-general-district-value.interface';
import { CreateGeneralBankDto } from './dtos/general-bank.dto';
import { CreateBranchWithAddressDto, UpdateBranchWithAddressDto } from './dtos/branch-address-map.dto';
import { CreateGeneralFinancerListDto, ListGeneralFinancerListDto, SearchGeneralFinancerListDto, UpdateGeneralFinancerListDto } from './dtos/general-financer-list-master.dto';
import {  GeneralFinancerList } from './interfaces/general-financer-list.interface';
import { CreateAddonsDto, ListAddonsDto, SearchAddonsDto, UpdateAddonsDto } from './dtos/addons.dto';
import { GeneralAddonsValue } from './interfaces/general-addons.interface';

@ApiTags("Master Management")
@Controller("reference")
export class MasterManagementController {
  constructor(private readonly vehicleService: MasterManagementService) { }

  @Post("motor/make")
  @ApiOperation({ summary: "Create a new make" })
  @ApiTags('Make')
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
           @ApiTags('Make')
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
           @ApiTags('Make')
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
           @ApiTags('Make')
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
           @ApiTags('Make')
  @ApiResponse({
    status: 200,
    description: "Make deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteMake(@Param("iplMakeId") iplMakeId: string): Promise<BaseResponse<null>> {
    const deleted = await this.vehicleService.deleteMake(iplMakeId);

    return ResponseFactory.success(null, "Make deleted successfully");
  }

  @Post("motor/model")
  @ApiOperation({ summary: "Create a new model" })
           @ApiTags('Model')
  @ApiResponse({ status: 201, description: "Model created successfully", type: BaseResponse<CreateModelDto> })
  async createModel(@Body() dto: CreateModelDto): Promise<BaseResponse<CreateModelDto>> {
    const model = await this.vehicleService.createModel(dto);
    return ResponseFactory.created(model, "Model created successfully");
  }

  @Get("motor/model/:iplModelId")
  @ApiOperation({ summary: "Get a model by ID" })
             @ApiTags('Model')
  @ApiResponse({ status: 200, description: "Model retrieved successfully", type: BaseResponse<CreateModelDto> })
  async getModel(@Param("iplModelId") iplModelId: string): Promise<BaseResponse<CreateModelDto>> {
    const model = await this.vehicleService.getModel(iplModelId);
    return ResponseFactory.success(model, "Model retrieved successfully");
  }

  @Put("motor/model/:iplModelId")
  @ApiOperation({ summary: "Update a model by ID" })
             @ApiTags('Model')
  @ApiResponse({ status: 200, description: "Model updated successfully", type: BaseResponse<CreateModelDto> })
  async updateModel(@Param("iplModelId") iplModelId: string, @Body() dto: UpdateModelDto): Promise<BaseResponse<CreateModelDto>> {
    const updatedModel = await this.vehicleService.updateModel({ ...dto, iplModelId });
    return ResponseFactory.success(updatedModel, "Model updated successfully");
  }

  @Get("motor/models")
  @ApiOperation({ summary: "List all models" })
    @ApiTags('Model')
  @ApiResponse({ status: 200, description: "Models retrieved successfully", type: BaseResponse<CreateModelDto[]> })
  async listModels(): Promise<BaseResponse<CreateModelDto[]>> {
    const models = await this.vehicleService.listModels();
    return ResponseFactory.success(models, "Models retrieved successfully");
  }

  @Delete("motor/model/:iplModelId")
  @ApiOperation({ summary: "Delete a model by ID" })
             @ApiTags('Model')
  @ApiResponse({ status: 200, description: "Model deleted successfully", type: BaseResponse<null> })
  async deleteModel(@Param("iplModelId") iplModelId: string): Promise<BaseResponse<null>> {
    await this.vehicleService.deleteModel(iplModelId);
    return ResponseFactory.success(null, "Model deleted successfully");
  }

  // ------------------- VARIANT -------------------
  @Post("motor/variant")
  @ApiOperation({ summary: "Create a new variant" })
             @ApiTags('Variant')
  @ApiResponse({ status: 201, description: "Variant created successfully", type: BaseResponse<CreateVariantDto> })
  async createVariant(@Body() dto: CreateVariantDto): Promise<BaseResponse<CreateVariantDto>> {
    const variant = await this.vehicleService.createVariant(dto);
    return ResponseFactory.created(variant, "Variant created successfully");
  }

  @Get("motor/variant/:iplVariantId")
  @ApiOperation({ summary: "Get a variant by ID" })
               @ApiTags('Variant')
  @ApiResponse({ status: 200, description: "Variant retrieved successfully", type: BaseResponse<CreateVariantDto> })
  async getVariant(@Param("iplVariantId") iplVariantId: string): Promise<BaseResponse<CreateVariantDto>> {
    const variant = await this.vehicleService.getVariant(iplVariantId);
    return ResponseFactory.success(variant, "Variant retrieved successfully");
  }

  @Put("motor/variant/:iplVariantId")
  @ApiOperation({ summary: "Update a variant by ID" })
               @ApiTags('Variant')
  @ApiResponse({ status: 200, description: "Variant updated successfully", type: BaseResponse<CreateVariantDto> })
  async updateVariant(@Param("iplVariantId") iplVariantId: string, @Body() dto: UpdateVariantDto): Promise<BaseResponse<CreateVariantDto>> {
    const updatedVariant = await this.vehicleService.updateVariant({ ...dto, iplVariantId });
    return ResponseFactory.success(updatedVariant, "Variant updated successfully");
  }

  @Get("motor/variants")
  @ApiOperation({ summary: "List all variants" })
               @ApiTags('Variant')
  @ApiResponse({ status: 200, description: "Variants retrieved successfully", type: BaseResponse<CreateVariantDto[]> })
  async listVariants(): Promise<BaseResponse<CreateVariantDto[]>> {
    const variants = await this.vehicleService.listVariants();
    return ResponseFactory.success(variants, "Variants retrieved successfully");
  }

  @Delete("motor/variant/:iplVariantId")
  @ApiOperation({ summary: "Delete a variant by ID" })
               @ApiTags('Variant')
  @ApiResponse({ status: 200, description: "Variant deleted successfully", type: BaseResponse<null> })
  async deleteVariant(@Param("iplVariantId") iplVariantId: string): Promise<BaseResponse<null>> {
    await this.vehicleService.deleteVariant(iplVariantId);
    return ResponseFactory.success(null, "Variant deleted successfully");
  }

  @Get('parse')
  @ApiOperation({ summary: 'Parse full vehicle string into make, model, variant' })
               @ApiTags('Parse')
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

  // ------------------- Body Style -------------------

  @Post("motor/bodystyle")
  @ApiOperation({ summary: "Create a new body style" })
  @ApiTags('Vehicle Body Style')
  @ApiResponse({ status: 201, description: "Body style created successfully", type: BaseResponse<CreateBodyStyleDto> })
  async createBodyStyle(@Body() dto: CreateBodyStyleDto): Promise<BaseResponse<CreateBodyStyleDto>> {
    console.log('reqqqqqqqqq', dto);

    const bodyStyle = await this.vehicleService.createBodyStyle(dto);
    return ResponseFactory.created(bodyStyle, "Body style created successfully");
  }

  @Get("motor/bodystyle/:iplBodyStyleId")
  @ApiOperation({ summary: "Get a body style by ID" })
  @ApiTags('Vehicle Body Style')
  @ApiResponse({ status: 200, description: "Body style retrieved successfully", type: BaseResponse<CreateBodyStyleDto> })
  async getBodyStyle(@Param("iplBodyStyleId") iplBodyStyleId: string): Promise<BaseResponse<CreateBodyStyleDto>> {
    const bodyStyle = await this.vehicleService.getBodyStyle(iplBodyStyleId);
    return ResponseFactory.success(bodyStyle, "Body style retrieved successfully");
  }

  @Put("motor/bodystyle/:iplBodyStyleId")
  @ApiOperation({ summary: "Update a body style by ID" })
  @ApiTags('Vehicle Body Style')
  @ApiResponse({ status: 200, description: "Body style updated successfully", type: BaseResponse<UpdateBodyStyleDto> })
  async updateBodyStyle(@Param("iplBodyStyleId") iplBodyStyleId: string, @Body() dto: UpdateBodyStyleDto): Promise<BaseResponse<UpdateBodyStyleDto>> {
    const updatedBodyStyle = await this.vehicleService.updateBodyStyle({ ...dto, iplBodyStyleId });
    return ResponseFactory.success(updatedBodyStyle, "Body style updated successfully");
  }

  @Get("motor/bodystyles")
  @ApiOperation({ summary: "List all body styles with pagination" })
  @ApiTags('Vehicle Body Style')
  @ApiResponse({
    status: 200,
    description: "Body styles retrieved successfully",
    type: BaseResponse,
  })
  async listBodyStyles(@Query() query: PaginationDto): Promise<BaseResponse<any>> {
    const { page = 1, limit = 10 } = query;
    const { items, total, currentPage, totalPages } = await this.vehicleService.listBodyStyles({ page, limit });

    return ResponseFactory.success(
      { items, total, page: currentPage, limit, totalPages },
      "Body styles retrieved successfully"
    );
  }

  @Delete("motor/bodystyle/:iplBodyStyleId")
  @ApiOperation({ summary: "Delete a body style by ID" })
  @ApiTags('Vehicle Body Style')
  @ApiResponse({ status: 200, description: "Body style deleted successfully", type: BaseResponse<null> })
  async deleteBodyStyle(@Param("iplBodyStyleId") iplBodyStyleId: string): Promise<BaseResponse<null>> {
    await this.vehicleService.deleteBodyStyle(iplBodyStyleId);
    return ResponseFactory.success(null, "Body style deleted successfully");
  }


  // ------------------- Body Type -------------------

  @Post("motor/body_type")
  @ApiOperation({ summary: "Create a new body type" })
  @ApiTags('Vehicle Body Type')
  @ApiResponse({ status: 201, description: "Body type created successfully", type: BaseResponse<CreateBodyTypeDto> })
  async createBodyType(@Body() dto: CreateBodyTypeDto): Promise<BaseResponse<CreateBodyTypeDto>> {
    console.log('reqqqqqqqqq', dto);

    const bodyType = await this.vehicleService.createBodyType(dto);
    return ResponseFactory.created(bodyType, "Body type created successfully");
  }

  @Get("motor/body_type/:iplBodyTypeId")
  @ApiOperation({ summary: "Get a body type by ID" })
  @ApiTags('Vehicle Body Type')
  @ApiResponse({ status: 200, description: "Body type retrieved successfully", type: BaseResponse<CreateBodyTypeDto> })
  async getBodyType(@Param("iplBodyTypeId") iplBodyTypeId: string): Promise<BaseResponse<CreateBodyTypeDto>> {
    const bodyType = await this.vehicleService.getBodyType(iplBodyTypeId);
    return ResponseFactory.success(bodyType, "Body type retrieved successfully");
  }

  @Put("motor/body_type/:iplBodyTypeId")
  @ApiOperation({ summary: "Update a body style by ID" })
  @ApiTags('Vehicle Body Type')
  @ApiResponse({ status: 200, description: "Body type updated successfully", type: BaseResponse<UpdateBodyTypeDto> })
  async updateBodyType(@Param("iplBodyTypeId") iplBodyTypeId: string, @Body() dto: UpdateBodyTypeDto): Promise<BaseResponse<UpdateBodyTypeDto>> {
    const updatedBodyType = await this.vehicleService.updateBodyType({ ...dto, iplBodyTypeId });
    return ResponseFactory.success(updatedBodyType, "Body type updated successfully");
  }

  @Get("motor/body_type")
  @ApiOperation({ summary: "List all body styles with pagination" })
  @ApiTags('Vehicle Body Type')
  @ApiResponse({
    status: 200,
    description: "Body types retrieved successfully",
    type: BaseResponse,
  })
  async listBodyTypes(@Query() query: PaginationDto): Promise<BaseResponse<any>> {
    const { page = 1, limit = 10 } = query;
    const { items, total, currentPage, totalPages } = await this.vehicleService.listBodyType({ page, limit });

    return ResponseFactory.success(
      { items, total, page: currentPage, limit, totalPages },
      "Body types retrieved successfully"
    );
  }

  @Delete("motor/body_type/:iplBodyTypeId")
  @ApiOperation({ summary: "Delete a body type by ID" })
  @ApiTags('Vehicle Body Type')
  @ApiResponse({ status: 200, description: "Body type deleted successfully", type: BaseResponse<null> })
  async deleteBodyType(@Param("iplBodyTypeId") iplBodyTypeId: string): Promise<BaseResponse<null>> {
    await this.vehicleService.deleteBodyType(iplBodyTypeId);
    return ResponseFactory.success(null, "Body type deleted successfully");
  }


  // ------------------- Insurer Master -------------------
  @Post("motor/insurer_master")
  @ApiOperation({ summary: "Create a new Insurer master" })
  @ApiTags('General Insurer')
  @ApiResponse({
    status: 201,
    description: "Insurer master created successfully",
    type: BaseResponse<insurerMaster>,
  })
  async createInsurerMaster(
    @Body() dto: CreateInsurerDto
  ): Promise<BaseResponse<insurerMaster>> {
    const insurerMaster = await this.vehicleService.createInsurerMaster(dto);
    return ResponseFactory.created(
      insurerMaster,
      "Insurer master created successfully"
    );
  }

  @Get("motor/insurer_master/:iplInsurerId")
  @ApiOperation({ summary: "Get a insurer master by ID" })
  @ApiTags('General Insurer')
  @ApiResponse({
    status: 200,
    description: "Insurer master retrieved successfully",
    type: BaseResponse<insurerMaster>,
  })
  async getInsurerMaster(
    @Param("iplInsurerId") iplInsurerId: string
  ): Promise<BaseResponse<insurerMaster>> {
    const insurerMaster = await this.vehicleService.getInsurerMaster(iplInsurerId);
    return ResponseFactory.success(
      insurerMaster,
      "insurer master retrieved successfully"
    );
  }

  @Put("motor/insurer_master/:iplInsurerId")
  @ApiOperation({ summary: "Update a insurer master by ID" })
  @ApiTags('General Insurer')
  @ApiResponse({
    status: 200,
    description: "Insurer master updated successfully",
    type: BaseResponse<insurerMaster>,
  })
  async updateInsurerMaster(
    @Param("iplInsurerId") iplInsurerId: string,
    @Body() dto: UpdateInsurerDto
  ): Promise<BaseResponse<insurerMaster>> {
    const updatedInsurerMaster = await this.vehicleService.updateInsurerMaster({
      ...dto,
      iplInsurerId,
    });
    return ResponseFactory.success(
      updatedInsurerMaster,
      "insurer master updated successfully"
    );
  }

  @Get("motor/insurer_list")
  @ApiOperation({ summary: "List all insurer master data with pagination" })
  @ApiTags('General Insurer')
  @ApiResponse({
    status: 200,
    description: "insurer master data retrieved successfully",
    type: BaseResponse, // keep generic if list
  })
  async listInsurerMaster(
    @Query() query: PaginationDto
  ): Promise<BaseResponse<any>> {
    const { page = 1, limit = 10 } = query;
    const { items, total, currentPage, totalPages } =
      await this.vehicleService.listInsurerMaster({ page, limit });

    return ResponseFactory.success(
      { items, total, page: currentPage, limit, totalPages },
      "insurer master data retrieved successfully"
    );
  }

  @Delete("motor/insurer_master/:iplInsurerId")
  @ApiOperation({ summary: "Delete a insurer master by ID" })
  @ApiTags('General Insurer')
  @ApiResponse({
    status: 200,
    description: "insurer master deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteInsurerMaster(
    @Param("iplInsurerId") iplInsurerId: string
  ): Promise<BaseResponse<null>> {
    await this.vehicleService.deleteInsurerMaster(iplInsurerId);
    return ResponseFactory.success(null, "insurer master deleted successfully");
  }




  @Post('/motor/bulkUpload/:entity')
  @ApiOperation({ summary: "bulk data upload" })
  @ApiTags('Bulk Upload')
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
      required: ['file'],
    },
  })
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @Param('entity') entity: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.vehicleService.bulkUpload(entity, file);
  }

  // Create KeyValueCategory

  @Post("motor/category-value")
  @ApiOperation({ summary: "Create a new category" })
  @ApiTags('Key Value Category')
 @ApiResponse({
    status: 201,
    description: "category created successfully",
    type: BaseResponse<CreateKeyValueCategoryDto>,
  })
  async createCategory(
    @Body() dto: CreateKeyValueCategoryDto
  ): Promise<BaseResponse<CreateKeyValueCategoryDto>> {
    const category = await this.vehicleService.createCategory(dto);
    return ResponseFactory.created(category, "category created successfully");
  }

  // KeyValueCategory ListAll

  @Get("motor/category-value-list-all")
  @ApiOperation({ summary: "List all Category key Value" })
  @ApiTags('Key Value Category')

  @ApiResponse({
    status: 200,
    description: "Category key Value retrieved successfully",
    type: BaseResponse<CreateKeyValueCategoryDto[]>,
  })
  async listCategoryKeyValue(): Promise<BaseResponse<CreateKeyValueCategoryDto[]>> {
    const categoryvalue = await this.vehicleService.listCategorykeyValue();

    return ResponseFactory.success(categoryvalue, "Category key Value  retrieved successfully");
  }

  @Get("motor/category-key-value/:id")
  @ApiOperation({ summary: "Get a Category Key Value  by ID" })
    @ApiTags('Key Value Category')
  @ApiResponse({
    status: 200,
    description: "Category Key Value retrieved successfully",
    type: BaseResponse<CreateKeyValueCategoryDto>,
  })
  async getCategoryKeyValue(
    @Param("id") id: string
  ): Promise<BaseResponse<CreateKeyValueCategoryDto>> {
    const category = await this.vehicleService.getCategoryKeyValue(id);
    return ResponseFactory.success(category, "Category Key Value retrieved successfully");
  }

  @Post("motor/category-value-list")
  @ApiOperation({ summary: "List Category key Values with filters, pagination and sort" })
    @ApiTags('Key Value Category')
  @ApiResponse({
    status: 200,
    description: "Category key Values retrieved successfully",
    type: BaseResponse<{ items: CreateKeyValueCategoryDto[]; total: number }>,
  })
  async listCategoryValue(
    @Body() dto: ListCategoryFilterDto,
  ): Promise<BaseResponse<{ items: CreateKeyValueCategoryDto[]; total: number }>> {

    const categoryvalue = await this.vehicleService.listCategoryValue(dto);

    return ResponseFactory.success(
      categoryvalue,
      "Category key Values retrieved successfully"
    );
  }

  @Put("motor/category-key-value/:id")
  @ApiOperation({ summary: "Update a Category Key Value by ID" })
    @ApiTags('Key Value Category')
  @ApiResponse({
    status: 200,
    description: "Category Key Value updated successfully",
    type: BaseResponse<UpdateKeyValueCategoryDto>,
  })
  async updateCategoryKeyValue(
    @Param("id") id: string,
    @Body() dto: UpdateKeyValueCategoryDto
  ): Promise<BaseResponse<UpdateKeyValueCategoryDto>> {
    const updatedCategoryKeyValue = await this.vehicleService.updateCategoryKeyValue({
      ...dto,
      id: id,
    });

    return ResponseFactory.success<UpdateKeyValueCategoryDto>(
      updatedCategoryKeyValue,
      "Category Key Value updated successfully"
    );
  }

  @Delete("motor/delete-category-key-value/:id")
  @ApiOperation({ summary: "Delete a Category Key Value by ID" })
  @ApiTags('Key Value Category')
  @ApiResponse({
    status: 200,
    description: "Category Key Value deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteCategoryKeyValue(@Param("id") id: string): Promise<BaseResponse<null>> {
    await this.vehicleService.deleteCategoryValue(id);

    return ResponseFactory.success(null, "Category Key Value deleted successfully");
  }



  // Create KeyValueStore
  @Post("motor/key-value-store")
  @ApiOperation({ summary: "Create a new keyValue Store" })
  @ApiTags('Key Value Store')
  @ApiResponse({
    status: 201,
    description: "Key Value Store created successfully",
    type: BaseResponse<KeyValueStore>,
  })
  async createKeyValueStore(
    @Body() dto: CreateKeyValueStoreDto
  ): Promise<BaseResponse<KeyValueStore>> {
    const keyValue = await this.vehicleService.createKeyValueStore(dto);
    return ResponseFactory.created(keyValue, "KeyValueStore created successfully");
  }

  // List all KeyValueStore (without pagination)
  @Get("motor/key-value-store-list-all")
  @ApiOperation({ summary: "List all key Value Store" })
   @ApiTags('Key Value Store')
  @ApiResponse({
    status: 200,
    description: "Key Value Store retrieved successfully",
    type: BaseResponse<KeyValueStore[]>,
  })
  async listKeyValueStore(): Promise<BaseResponse<KeyValueStore[]>> {
    const list = await this.vehicleService.listKeyValueStore();
    return ResponseFactory.success(list, "Key Value Store retrieved successfully");
  }

  // Get KeyValueStore by ID
  @Get("motor/key-value-store/:id")
  @ApiOperation({ summary: "Get a Key Value Store by ID" })
   @ApiTags('Key Value Store')
  @ApiResponse({
    status: 200,
    description: "Key Value Store retrieved successfully",
    type: BaseResponse<KeyValueStore>,
  })
  async getKeyValueStore(
    @Param("id") id: string
  ): Promise<BaseResponse<KeyValueStore>> {
    const keyValue = await this.vehicleService.getKeyValueStore(id);
    return ResponseFactory.success(keyValue, "Key Value Store retrieved successfully");
  }

  // List KeyValueStore with pagination
  @Post("motor/key-value-store-list")
  @ApiOperation({ summary: "List Key Values Store with pagination" })
  @ApiTags('Key Value Store')
  @ApiResponse({
    status: 200,
    description: "Key Values Store retrieved successfully",
    type: BaseResponse<{ items: KeyValueStore[]; total: number }>,
  })

  async listKeyValueStoreAll(
    @Body() dto: ListKeyValueStoreDto
  ): Promise<BaseResponse<{ items: KeyValueStore[]; total: number }>> {
    const { page, limit, categoryId, keyName } = dto;
    const result = await this.vehicleService.listKeyValueStoreAll(page, limit, categoryId, keyName);
    return ResponseFactory.success(result, "Key Values Store retrieved successfully");
  }

  // Update KeyValueStore
  @Put("motor/key-value-store/:id")
  @ApiOperation({ summary: "Update a Key Value Store by ID" })
    @ApiTags('Key Value Store')
  @ApiResponse({
    status: 200,
    description: "Key Value Store updated successfully",
    type: BaseResponse<KeyValueStore>,
  })
  async updateKeyValueStore(
    @Param("id") id: string,
    @Body() dto: UpdateKeyValueStoreDto
  ): Promise<BaseResponse<KeyValueStore>> {
    const updated = await this.vehicleService.updateKeyValueStore({ ...dto, id });
    return ResponseFactory.success(updated, "Key Value Store updated successfully");
  }

  // Delete KeyValueStore
  @Delete("motor/key-value-store/:id")
  @ApiOperation({ summary: "Delete a Key Value Store by ID" })
    @ApiTags('Key Value Store')
  @ApiResponse({
    status: 200,
    description: "Key Value Store deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteKeyValueStore(
    @Param("id") id: string
  ): Promise<BaseResponse<null>> {
    await this.vehicleService.deleteKeyValueStore(id);
    return ResponseFactory.success(null, "Key Value Store deleted successfully");
  }
  // KeyValueStore Search
  @Post("motor/key-value-store-search")
  @ApiOperation({ summary: "Create a keyValue Search" })
    @ApiTags('Key Value Store')
  @ApiResponse({
    status: 201,
    description: "Key Value Search retrieved successfully",
    type: BaseResponse<KeyValueStore>,
  })
  async keyValueStoreSearch(
    @Body() searchDto: SearchCategoryDto,
  ): Promise<BaseResponse<{ items: SearchCategoryDto[]; total: number }>> {

    const result = await this.vehicleService.keyValueStoreSearch(searchDto);
    return ResponseFactory.success(result, 'Search results retrieved successfully');
  }



  @Post("motor/general-country-create")
  @ApiOperation({ summary: "Create a new Country" })
  @ApiTags('General Country')
  @ApiResponse({
    status: 201,
    description: "Country created successfully",
    type: BaseResponse<CreateGeneralCountryDto>,
  })
  async createGeneralCountry(
    @Body() dto: CreateGeneralCountryDto
  ): Promise<BaseResponse<CountryValue>> {
    const country = await this.vehicleService.createGeneralCountry(dto);
    return ResponseFactory.created(country, "country created successfully");
  }


  // List all Country (without pagination)
  @Get("motor/country-list-all")
  @ApiOperation({ summary: "List all  Countries" })
  @ApiTags('General Country')
  @ApiResponse({
    status: 200,
    description: "Country List Retrieved Successfully",
    type: BaseResponse<CountryValue[]>,
  })
  async listCountryAll(): Promise<BaseResponse<CountryValue[]>> {
    const list = await this.vehicleService.listCountryAll();
    return ResponseFactory.success(list, "country list retrieved successfully");
  }

  // Get CountryList by ID
  @Get("motor/country/:id")
  @ApiOperation({ summary: "Get a  Country by ID" })
  @ApiTags('General Country')
  @ApiResponse({
    status: 200,
    description: "Get Country retrieved successfully",
    type: BaseResponse<CountryValue>,
  })
  async getCountry(
    @Param("id") id: string
  ): Promise<BaseResponse<CountryValue>> {
    const country = await this.vehicleService.getCountry(id);
    return ResponseFactory.success(country, "Country retrieved successfully");
  }

  // List Country with pagination
  @Post("motor/country-list")
  @ApiOperation({ summary: "Country List with pagination" })
   @ApiTags('General Country')
  @ApiResponse({
    status: 200,
    description: "Country List retrieved successfully",
    type: BaseResponse<{ items: CountryValue[]; total: number }>,
  })

  async listCountry(
    @Body() dto: ListGeneralCountryDto
  ): Promise<BaseResponse<{ items: CountryValue[]; total: number }>> {
    const countryList = await this.vehicleService.listCountry(dto);
    const result = {
      items: countryList,
      total: countryList.length,
    };

    return ResponseFactory.success(result, "Country list retrieved successfully");
  }

  // Update Country
  @Put("motor/country-update/:id")
  @ApiOperation({ summary: "Update a Country by ID" })
  @ApiTags('General Country')
  @ApiResponse({
    status: 200,
    description: "Country updated successfully",
    type: BaseResponse<CountryValue>,
  })
  async updateCountry(
    @Param("id") id: string,
    @Body() dto: UpdateGeneralCountryDto
  ): Promise<BaseResponse<CountryValue>> {
    const updated = await this.vehicleService.updateCountry({ ...dto, id });
    return ResponseFactory.success(updated, "Country updated successfully");
  }

  // Delete Country
  @Delete("motor/delete-country/:id")
  @ApiOperation({ summary: "Delete a Country by ID" })
  @ApiTags('General Country')
  @ApiResponse({
    status: 200,
    description: "Country deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteCountry(
    @Param("id") id: string
  ): Promise<BaseResponse<null>> {
    await this.vehicleService.deleteCountry(id);
    return ResponseFactory.success(null, "Country deleted successfully");
  }
  // Country Search
  @Post("motor/country-search")
  @ApiOperation({ summary: "Create a country Search" })
  @ApiTags('General Country')
  @ApiResponse({
    status: 201,
    description: "country retrieved successfully",
    type: BaseResponse<CountryValue>,
  })
  async countrySearch(
    @Body() searchDto: SearchGeneralCountryDto,
  ): Promise<BaseResponse<{ items: SearchGeneralCountryDto[]; total: number }>> {

    const result = await this.vehicleService.countrySearch(searchDto);
    return ResponseFactory.success(result, 'Search results retrieved successfully');
  }


  @Post("motor/general-state-create")
  @ApiOperation({ summary: "Create a new State" })
  @ApiTags('General State')
  @ApiResponse({
    status: 201,
    description: "State created successfully",
    type: BaseResponse<CreateGeneralStateDto>,
  })
  async createGeneralState(
    @Body() dto: CreateGeneralStateDto
  ): Promise<BaseResponse<StateValue>> {
    const country = await this.vehicleService.createGeneralState(dto);
    return ResponseFactory.created(country, "State created successfully");
  }
  @Get("motor/state-list-all")
  @ApiOperation({ summary: "List all state" })
  @ApiTags('General State')
  @ApiResponse({
    status: 200,
    description: "state List Retrieved Successfully",
    type: BaseResponse<StateValue[]>,
  })
  async listStateAll(): Promise<BaseResponse<StateValue[]>> {
    const list = await this.vehicleService.listStateAll();
    return ResponseFactory.success(list, "State list retrieved successfully");
  }

  @Get("motor/state/:id")
  @ApiOperation({ summary: "Get a  State by ID" })
  @ApiTags('General State')
  @ApiResponse({
    status: 200,
    description: "Get State retrieved successfully",
    type: BaseResponse<StateValue>,
  })
  async getState(
    @Param("id") id: string
  ): Promise<BaseResponse<StateValue>> {
    const keyValue = await this.vehicleService.getState(id);
    return ResponseFactory.success(keyValue, "State retrieved successfully");
  }

  // List State with pagination
  @Post("motor/state-list")
  @ApiOperation({ summary: "State List  with filters, pagination and sort" })
  @ApiTags('General State')
  @ApiResponse({
    status: 200,
    description: "State List retrieved successfully",
    type: BaseResponse<{ items: StateValue[]; total: number }>,
  })

  async listState(
    @Body() dto: ListGeneralStateDto
  ): Promise<BaseResponse<{ items: StateValue[]; total: number }>> {
    const stateList = await this.vehicleService.listState(dto);

    const result = {
      items: stateList,
      total: stateList.length,
    };

    return ResponseFactory.success(result, "State list retrieved successfully");
  }

  // Update State
  @Put("motor/state-update/:id")
  @ApiOperation({ summary: "Update a State by ID" })
  @ApiTags('General State')
  @ApiResponse({
    status: 200,
    description: "State updated successfully",
    type: BaseResponse<StateValue>,
  })
  async updateState(
    @Param("id") id: string,
    @Body() dto: UpdateGeneralStateDto
  ): Promise<BaseResponse<StateValue>> {
    const updated = await this.vehicleService.updateState({ ...dto, id });
    return ResponseFactory.success(updated, "State updated successfully");
  }

  // Delete State
  @Delete("motor/delete-state/:id")
  @ApiOperation({ summary: "Delete a State by ID" })
   @ApiTags('General State')
  @ApiResponse({
    status: 200,
    description: "State deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteState(
    @Param("id") id: string
  ): Promise<BaseResponse<null>> {
    await this.vehicleService.deleteState(id);
    return ResponseFactory.success(null, "State deleted successfully");
  }

  @Post("motor/state-search")
  @ApiOperation({ summary: "Create a state Search" })
  @ApiTags('General State')
  @ApiResponse({
    status: 201,
    description: "state retrieved successfully",
    type: BaseResponse<StateValue>,
  })
  async stateSearch(
    @Body() searchDto: SearchGeneralStateDto,
  ): Promise<BaseResponse<{ items: SearchGeneralStateDto[]; total: number }>> {

    const result = await this.vehicleService.stateSearch(searchDto);
    return ResponseFactory.success(result, 'Search results retrieved successfully');
  }


  @Post("motor/general-district-create")
  @ApiOperation({ summary: "Create a new District" })
  @ApiTags('General District')
  @ApiResponse({
    status: 201,
    description: "District created successfully",
    type: BaseResponse<CreateGeneralDistrictDto>,
  })


  async createGeneralDistrict(
    @Body() dto: CreateGeneralDistrictDto
  ): Promise<BaseResponse<GeneralDistrict>> {
    const district = await this.vehicleService.createGeneralDistrict(dto);
    return ResponseFactory.created(district, "District created successfully");
  }


  // List all District (without pagination)
  @Get("motor/district-list-all")
  @ApiOperation({ summary: "List all  District" })
  @ApiTags('General District')
  @ApiResponse({
    status: 200,
    description: "District List Retrieved Successfully",
    type: BaseResponse<GeneralDistrict[]>,
  })
  async listDistrictAll(): Promise<BaseResponse<GeneralDistrict[]>> {
    const list = await this.vehicleService.listDistrictAll();
    return ResponseFactory.success(list, "District list retrieved successfully");
  }

  // Get DistrictList by ID
  @Get("motor/district/:id")
  @ApiOperation({ summary: "Get a  District by ID" })
  @ApiTags('General District')
  @ApiResponse({
    status: 200,
    description: "Get District retrieved successfully",
    type: BaseResponse<GeneralDistrict>,
  })
  async getDistrict(
    @Param("id") id: string
  ): Promise<BaseResponse<GeneralDistrict>> {
    const district = await this.vehicleService.getDistrict(id);
    return ResponseFactory.success(district, "District retrieved successfully");
  }

  // List District with pagination
  @Post("motor/district-list")
  @ApiOperation({ summary: "District List with pagination" })
  @ApiTags('General District')
  @ApiResponse({
    status: 200,
    description: "District List retrieved successfully",
    type: BaseResponse<{ items: GeneralDistrict[]; total: number }>,
  })

  async listDistrict(
    @Body() dto: ListGeneralDistrictDto
  ): Promise<BaseResponse<{ items: GeneralDistrict[]; total: number }>> {
    const districtList = await this.vehicleService.listDistrict(dto);

    const result = {
      items: districtList,
      total: districtList.length,
    };

    return ResponseFactory.success(result, "District list retrieved successfully");
  }

  // Update District
  @Put("motor/district-update/:id")
  @ApiOperation({ summary: "Update a District by ID" })
   @ApiTags('General District')
  @ApiResponse({
    status: 200,
    description: "District updated successfully",
    type: BaseResponse<GeneralDistrict>,
  })
  async updateDistrict(
    @Param("id") id: string,
    @Body() dto: UpdateGeneralDistrictDto
  ): Promise<BaseResponse<GeneralDistrict>> {
    const updated = await this.vehicleService.updateDistrict({ ...dto, id });
    return ResponseFactory.success(updated, "District updated successfully");
  }

  // Delete District
  @Delete("motor/delete-district/:id")
  @ApiOperation({ summary: "Delete a District by ID" })
  @ApiTags('General District')
  @ApiResponse({
    status: 200,
    description: "District deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteDistrict(
    @Param("id") id: string
  ): Promise<BaseResponse<null>> {
    await this.vehicleService.deleteDistrict(id);
    return ResponseFactory.success(null, "District deleted successfully");
  }

  @Post("motor/district-search")
  @ApiOperation({ summary: "Create a District Search" })
  @ApiTags('General District')
  @ApiResponse({
    status: 201,
    description: "District retrieved successfully",
    type: BaseResponse<GeneralDistrict>,
  })
  async districtSearch(
    @Body() searchDto: SearchDistrictDto,
  ): Promise<BaseResponse<{ items: SearchDistrictDto[]; total: number }>> {

    const result = await this.vehicleService.districtSearch(searchDto);
    return ResponseFactory.success(result, 'Search results retrieved successfully');
  }
  @Post("motor/general-pincode-create")
  @ApiOperation({ summary: "Create a new Pincode" })
    @ApiTags('General Pincode')

  @ApiResponse({
    status: 201,
    description: "Pincode created successfully",
    type: BaseResponse<CreateGeneralPincodeDto>,
  })


  async createGeneralPincode(
    @Body() dto: CreateGeneralPincodeDto
  ): Promise<BaseResponse<GeneralPincodeValue>> {
    const pincode = await this.vehicleService.createGeneralPincode(dto);
    return ResponseFactory.created(pincode, "Pincode created successfully");
  }


  // List all Pincode (without pagination)
  @Get("motor/pincode-list-all")
  @ApiOperation({ summary: "List all  Pincode" })
  @ApiTags('General Pincode')
  @ApiResponse({
    status: 200,
    description: "Pincode List Retrieved Successfully",
    type: BaseResponse<GeneralPincodeValue[]>,
  })
  async listPincodeAll(): Promise<BaseResponse<GeneralPincodeValue[]>> {
    const list = await this.vehicleService.listPincodeAll();
    return ResponseFactory.success(list, "Pincode list retrieved successfully");
  }

  // Get PincodeList by ID
  @Get("motor/pincode/:id")
  @ApiOperation({ summary: "Get a  Pincode by ID" })
      @ApiTags('General Pincode')
  @ApiResponse({
    status: 200,
    description: "Get Pincode retrieved successfully",
    type: BaseResponse<GeneralPincodeValue>,
  })
  async getPincode(
    @Param("id") id: string
  ): Promise<BaseResponse<GeneralPincodeValue>> {
    const PinCodeValue = await this.vehicleService.getPincode(id);
    return ResponseFactory.success(PinCodeValue, "Pincode retrieved successfully");
  }

  // List Pincode with pagination
  @Post("motor/pincode-list")
  @ApiOperation({ summary: "Pincode List with pagination" })
      @ApiTags('General Pincode')
  @ApiResponse({
    status: 200,
    description: "Pincode List retrieved successfully",
    type: BaseResponse<{ items: GeneralPincodeValue[]; total: number }>,
  })

  async listPincode(
    @Body() dto: ListGeneralPincodeDto
  ): Promise<BaseResponse<{ items: GeneralPincodeValue[]; total: number }>> {
    const pincodeList = await this.vehicleService.listPincode(dto);

    const result = {
      items: pincodeList,
      total: pincodeList.length,
    };

    return ResponseFactory.success(result, "Pincode list retrieved successfully");
  }

  // Update Pincode
  @Put("motor/pincode-update/:id")
  @ApiOperation({ summary: "Update a Pincode by ID" })
    @ApiTags('General Pincode')
  @ApiResponse({
    status: 200,
    description: "Pincode updated successfully",
    type: BaseResponse<GeneralPincodeValue>,
  })
  async updatePincode(
    @Param("id") id: string,
    @Body() dto: UpdateGeneralPincodeDto
  ): Promise<BaseResponse<GeneralPincodeValue>> {
    const updated = await this.vehicleService.updatePincode({ ...dto, id });
    return ResponseFactory.success(updated, "Pincode updated successfully");
  }

  // Delete Pincode
  @Delete("motor/delete-pincode/:id")
  @ApiOperation({ summary: "Delete a Pincode by ID" })
  @ApiTags('General Pincode')
  @ApiResponse({
    status: 200,
    description: "Pincode deleted successfully",
    type: BaseResponse<null>,
  })
  async deletePincode(
    @Param("id") id: string
  ): Promise<BaseResponse<null>> {
    await this.vehicleService.deletePincode(id);
    return ResponseFactory.success(null, "Pincode deleted successfully");
  }

  @Post("motor/pincode-search")
  @ApiOperation({ summary: "Create a Pincode Search" })
  @ApiTags('General Pincode')
  @ApiResponse({
    status: 201,
    description: "Pincode retrieved successfully",
    type: BaseResponse<GeneralPincodeValue>,
  })
  async pincodeSearch(
    @Body() searchDto: SearchGeneralPincodeDto,
  ): Promise<BaseResponse<{ items: SearchGeneralPincodeDto[]; total: number }>> {

    const result = await this.vehicleService.pincodeSearch(searchDto);
    return ResponseFactory.success(result, 'Search results retrieved successfully');
  }
  @Post("motor/general-city-create")
  @ApiOperation({ summary: "Create a new City" })
 @ApiTags('General City')
  @ApiResponse({
    status: 201,
    description: "Pincode created successfully",
    type: BaseResponse<CreateGeneralCityDto>,
  })


  async createGeneralCity(
    @Body() dto: CreateGeneralCityDto
  ): Promise<BaseResponse<CityValue>> {
    const pincode = await this.vehicleService.createGeneralCity(dto);
    return ResponseFactory.created(pincode, "city created successfully");
  }


  // List all Pincode (without pagination)
  @Get("motor/city-list-all")
  @ApiOperation({ summary: "List all  city" })
   @ApiTags('General City')
  @ApiResponse({
    status: 200,
    description: "city List Retrieved Successfully",
    type: BaseResponse<GeneralPincodeValue[]>,
  })
  async listCityAll(): Promise<BaseResponse<CityValue[]>> {
    const list = await this.vehicleService.listCityAll();
    return ResponseFactory.success(list, "City list retrieved successfully");
  }

  // Get CityList by ID
  @Get("motor/city/:id")
  @ApiOperation({ summary: "Get a  city by ID" })
   @ApiTags('General City')
  @ApiResponse({
    status: 200,
    description: "Get City retrieved successfully",
    type: BaseResponse<CityValue>,
  })
  async getCity(
    @Param("id") id: string
  ): Promise<BaseResponse<CityValue>> {
    const CityValue = await this.vehicleService.getCity(id);
    return ResponseFactory.success(CityValue, "City retrieved successfully");
  }

  // List City with pagination
  @Post("motor/city-list")
  @ApiOperation({ summary: "City List with pagination" })
   @ApiTags('General City')
  @ApiResponse({
    status: 200,
    description: "City List retrieved successfully",
    type: BaseResponse<{ items: CityValue[]; total: number }>,
  })

  async listCity(
    @Body() dto: ListGeneralCityDto
  ): Promise<BaseResponse<{ items: CityValue[]; total: number }>> {
    const cityList = await this.vehicleService.listCity(dto);

    const result = {
      items: cityList,
      total: cityList.length,
    };

    return ResponseFactory.success(result, "City list retrieved successfully");
  }

  // Update City
  @Put("motor/city-update/:id")
  @ApiOperation({ summary: "Update a City by ID" })
   @ApiTags('General City')
  @ApiResponse({
    status: 200,
    description: "City updated successfully",
    type: BaseResponse<CityValue>,
  })
  async updateCity(
    @Param("id") id: string,
    @Body() dto: UpdateGeneralCityDto
  ): Promise<BaseResponse<CityValue>> {
    const updated = await this.vehicleService.updateCity({ ...dto, id });
    return ResponseFactory.success(updated, "City updated successfully");
  }

  // Delete City
  @Delete("motor/delete-city/:id")
  @ApiOperation({ summary: "Delete a City by ID" })
   @ApiTags('General City')
  @ApiResponse({
    status: 200,
    description: "City deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteCity(
    @Param("id") id: string
  ): Promise<BaseResponse<null>> {
    await this.vehicleService.deleteCity(id);
    return ResponseFactory.success(null, "City deleted successfully");
  }

  @Post("motor/city-search")
  @ApiOperation({ summary: "Create a city Search" })
   @ApiTags('General City')
  @ApiResponse({
    status: 201,
    description: "city retrieved successfully",
    type: BaseResponse<CityValue>,
  })
  async citySearch(
    @Body() searchDto: SearchGeneralCityDto,
  ): Promise<BaseResponse<{ items: SearchGeneralCityDto[]; total: number }>> {

    const result = await this.vehicleService.citySearch(searchDto);
    return ResponseFactory.success(result, 'Search results retrieved successfully');
  }


  @Post("motor/rto-create")
  @ApiOperation({ summary: "Create a new RTO" })
   @ApiTags('RTO')

  @ApiResponse({
    status: 201,
    description: "RTO created successfully",
    type: BaseResponse<RTOValue>,
  })


  async createRTO(
    @Body() dto: CreateRTODto
  ): Promise<BaseResponse<RTOValue>> {
    const rto = await this.vehicleService.createRTO(dto);
    return ResponseFactory.created(rto, "RTO created successfully");
  }


  // List all RTO (without pagination)
  @Get("motor/rto-list-all")
  @ApiOperation({ summary: "List all  rto" })
  @ApiTags('RTO')
  @ApiResponse({
    status: 200,
    description: "Rto List Retrieved Successfully",
    type: BaseResponse<RTOValue[]>,
  })
  async listRTOAll(): Promise<BaseResponse<RTOValue[]>> {
    const list = await this.vehicleService.listRTOAll();
    return ResponseFactory.success(list, "RTO list retrieved successfully");
  }

  // Get RTO by ID
  @Get("motor/rto/:id")
  @ApiOperation({ summary: "Get a  RTO by ID" })
     @ApiTags('RTO')
  @ApiResponse({
    status: 200,
    description: "Get RTO retrieved successfully",
    type: BaseResponse<RTOValue>,
  })
  async getRTO(
    @Param("id") id: string
  ): Promise<BaseResponse<RTOValue>> {
    const RTOValue = await this.vehicleService.getRTO(id);
    return ResponseFactory.success(RTOValue, "RTO retrieved successfully");
  }

  // List RTO with pagination
  @Post("motor/rto-list")
  @ApiOperation({ summary: "RTO List with pagination" })
  @ApiTags('RTO')
  @ApiResponse({
    status: 200,
    description: "RTO List retrieved successfully",
    type: BaseResponse<{ items: RTOValue[]; total: number }>,
  })

  async listRTO(
    @Body() dto: ListRTODto
  ): Promise<BaseResponse<{ items: RTOValue[]; total: number }>> {
    const RTOList = await this.vehicleService.listRTO(dto);

    const result = {
      items: RTOList,
      total: RTOList.length,
    };

    return ResponseFactory.success(result, "RTO list retrieved successfully");
  }

  // Update RTO
  @Put("motor/rto-update/:id")
  @ApiOperation({ summary: "Update a RTO by ID" })
   @ApiTags('RTO')
  @ApiResponse({
    status: 200,
    description: "RTO updated successfully",
    type: BaseResponse<RTOValue>,
  })
  async updateRTO(
    @Param("id") id: string,
    @Body() dto: UpdateRTODto
  ): Promise<BaseResponse<RTOValue>> {
    const updated = await this.vehicleService.updateRTO({ ...dto, id });
    return ResponseFactory.success(updated, "RTO updated successfully");
  }

  // Delete RTO
  @Delete("motor/delete-rto/:id")
  @ApiOperation({ summary: "Delete a RTO by ID" })
     @ApiTags('RTO')
  @ApiResponse({
    status: 200,
    description: "RTO deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteRTO(
    @Param("id") id: string
  ): Promise<BaseResponse<null>> {
    await this.vehicleService.deleteRTO(id);
    return ResponseFactory.success(null, "RTO deleted successfully");
  }

  @Post("motor/rto-search")
  @ApiOperation({ summary: "Create a RTO Search" })
     @ApiTags('RTO')
  @ApiResponse({
    status: 201,
    description: "RTO retrieved successfully",
    type: BaseResponse<RTOValue>,
  })
  async RTOSearch(
    @Body() searchDto: SearchGeneralRTODto,
  ): Promise<BaseResponse<{ items: SearchGeneralRTODto[]; total: number }>> {

    const result = await this.vehicleService.RTOSearch(searchDto);
    return ResponseFactory.success(result, 'Search results retrieved successfully');
  }


  // Create General Key Value Category

  @Post("motor/general-key-value-category")
  @ApiOperation({ summary: "Create a new General Key Value Category" })
     @ApiTags('General Key Value Category')
  @ApiResponse({
    status: 201,
    description: "General Key Value Category created successfully",
    type: BaseResponse<CreateGeneralKeyValueCategoryDto>,
  })
  async createGeneralKeyValueCategory(
    @Body() dto: CreateGeneralKeyValueCategoryDto
  ): Promise<BaseResponse<CreateGeneralKeyValueCategoryDto>> {
    const category = await this.vehicleService.createGeneralKeyValueCategory(dto);
    return ResponseFactory.created(category, "General Key Value Category Created Successfully");
  }

  // General Key Value Category ListAll

  @Get("motor/general-key-value-category-list-all")
  @ApiOperation({ summary: "List all General key Value Category" })
       @ApiTags('General Key Value Category')
  @ApiResponse({
    status: 200,
    description: "General key Value Category retrieved successfully",
    type: BaseResponse<CreateGeneralKeyValueCategoryDto[]>,
  })
  async listGeneralKeyValueCategoryAll(): Promise<BaseResponse<CreateGeneralKeyValueCategoryDto[]>> {
    const categoryvalue = await this.vehicleService.listGeneralKeyValueCategoryAll();

    return ResponseFactory.success(categoryvalue, "General key Value Category retrieved successfully");
  }

  @Get("motor/general-key-value-category/:id")
  @ApiOperation({ summary: "Get a  Key Value Category by ID" })
       @ApiTags('General Key Value Category')
  @ApiResponse({
    status: 200,
    description: "General Key Value Category retrieved successfully",
    type: BaseResponse<CreateGeneralKeyValueCategoryDto>,
  })
  async getGeneralKeyValueCategory(
    @Param("id") id: string
  ): Promise<BaseResponse<CreateGeneralKeyValueCategoryDto>> {
    const category = await this.vehicleService.getGeneralKeyValueCategory(id);
    return ResponseFactory.success(category, "General Key Value Category  retrieved successfully");
  }

  @Post("motor/general-key-value-category-list")
  @ApiOperation({ summary: "List General  key Values Category with filters, pagination and sort" })
       @ApiTags('General Key Value Category')
  @ApiResponse({
    status: 200,
    description: "General  key Values Category retrieved successfully",
    type: BaseResponse<{ items: CreateGeneralKeyValueCategoryDto[]; total: number }>,
  })
  async listGeneralKeyValueCategory(
    @Body() dto: ListGeneralKeyValueCategoryFilterDto,
  ): Promise<BaseResponse<{ items: CreateGeneralKeyValueCategoryDto[]; total: number }>> {

    const generalkeyvaluecategory = await this.vehicleService.listGeneralKeyValueCategory(dto);

    return ResponseFactory.success(
      generalkeyvaluecategory,
      "General key Values Category retrieved successfully"
    );
  }

  @Put("motor/general-key-value-category/:id")
  @ApiOperation({ summary: "Update a General  Key Value Category  by ID" })
  @ApiTags('General Key Value Category')
  @ApiResponse({
    status: 200,
    description: "General Key Value Category updated successfully",
    type: BaseResponse<UpdateGeneralKeyValueCategoryDto>,
  })
  async updateGeneralKeyValueCategory(
    @Param("id") id: string,
    @Body() dto: UpdateGeneralKeyValueCategoryDto
  ): Promise<BaseResponse<UpdateGeneralKeyValueCategoryDto>> {
    const updatedGeneralKeyValueCategory = await this.vehicleService.updateGeneralKeyValueCategory({
      ...dto,
      id: id,
    });

    return ResponseFactory.success<UpdateGeneralKeyValueCategoryDto>(
      updatedGeneralKeyValueCategory,
      "General Key Value Category updated successfully"
    );
  }

  @Delete("motor/delete-general-key-value-category/:id")
  @ApiOperation({ summary: "Delete a General Key Value Category by ID" })
  @ApiTags('General Key Value Category')
  @ApiResponse({
    status: 200,
    description: "General  Key Value Category deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteGeneralKeyValueCategory(@Param("id") id: string): Promise<BaseResponse<null>> {
    await this.vehicleService.deleteGeneralKeyValueCategory(id);

    return ResponseFactory.success(null, "General Key Value deleted successfully");
  }



   // Create General KeyValueStore
  @Post("motor/general-key-value-store")
  @ApiOperation({ summary: "Create a new keyValue Store" })
       @ApiTags('General Key Value Store')
  @ApiResponse({
    status: 201,
    description: "General Key Value Store created successfully",
    type: BaseResponse<GeneralKeyValueStore>,
  })
  async createGeneralKeyValueStore(
    @Body() dto: CreateGeneralKeyValueStoreDto
  ): Promise<BaseResponse<GeneralKeyValueStore>> {
    const keyValue = await this.vehicleService.createGeneralKeyValueStore(dto);
    return ResponseFactory.created(keyValue, "KeyValueStore created successfully");
  }

  // List all General KeyValueStore (without pagination)
  @Get("motor/general-key-value-store-list-all")
  @ApiOperation({ summary: "List all General key Value Store" })
   @ApiTags('General Key Value Store')
  @ApiResponse({
    status: 200,
    description: "General Key Value Store retrieved successfully",
    type: BaseResponse<GeneralKeyValueStore[]>,
  })
  async listGeneralKeyValueStore(): Promise<BaseResponse<GeneralKeyValueStore[]>> {
    const list = await this.vehicleService.listGeneralKeyValueStore();
    return ResponseFactory.success(list, "General Key Value Store retrieved successfully");
  }

  // Get KeyValueStore by ID
  @Get("motor/general-key-value-store/:id")
  @ApiOperation({ summary: "Get a General Key Value Store by ID" })
  @ApiTags('General Key Value Store')
  @ApiResponse({
    status: 200,
    description: "General Key Value Store retrieved successfully",
    type: BaseResponse<GeneralKeyValueStore>,
  })
  async getGeneralKeyValueStore(
    @Param("id") id: string
  ): Promise<BaseResponse<GeneralKeyValueStore>> {
    const keyValue = await this.vehicleService.getGeneralKeyValueStore(id);
    return ResponseFactory.success(keyValue, "General Key Value Store retrieved successfully");
  }

  // List General KeyValueStore with pagination
  @Post("motor/general-key-value-store-list")
  @ApiOperation({ summary: "List General Key Values Store with pagination" })
   @ApiTags('General Key Value Store')
  @ApiResponse({
    status: 200,
    description: "General Key Values Store retrieved successfully",
    type: BaseResponse<{ items: GeneralKeyValueStore[]; total: number }>,
  })

  async listGeneralKeyValueStoreAll(
    @Body() dto: ListGeneralKeyValueStoreDto
  ): Promise<BaseResponse<{ items: GeneralKeyValueStore[]; total: number }>> {
    const { page, limit, categoryId, keyName } = dto;
    const result = await this.vehicleService.listGeneralKeyValueStoreAll(page, limit, categoryId, keyName);
    return ResponseFactory.success(result, "General Key Values Store retrieved successfully");
  }

  // Update General KeyValueStore
  @Put("motor/general-key-value-store/:id")
  @ApiOperation({ summary: "Update a General Key Value Store by ID" })
  @ApiTags('General Key Value Store')
  @ApiResponse({
    status: 200,
    description: "General Key Value Store updated successfully",
    type: BaseResponse<GeneralKeyValueStore>,
  })
  async updateGeneralKeyValueStore(
    @Param("id") id: string,
    @Body() dto: UpdateGeneralKeyValueStoreDto
  ): Promise<BaseResponse<GeneralKeyValueStore>> {
    const updated = await this.vehicleService.updateGeneralKeyValueStore({ ...dto, id });
    return ResponseFactory.success(updated, "General Key Value Store updated successfully");
  }

  // Delete General  KeyValueStore
  @Delete("motor/general-key-value-store/:id")
  @ApiOperation({ summary: "Delete a General  Key Value Store by ID" })
   @ApiTags('General Key Value Store')
  @ApiResponse({
    status: 200,
    description: "General Key Value Store deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteGeneralKeyValueStore(
    @Param("id") id: string
  ): Promise<BaseResponse<null>> {
    await this.vehicleService.deleteGeneralKeyStoreCategory(id);
    return ResponseFactory.success(null, "General Key Value Store deleted successfully");
  }
  // KeyValueStore Search
  @Post("motor/general-key-value-store-search")
  @ApiOperation({ summary: "Create a General keyValue Search" })
   @ApiTags('General Key Value Store')
  @ApiResponse({
    status: 201,
    description: "General Key Value Store Search retrieved successfully",
    type: BaseResponse<GeneralKeyValueStore>,
  })
  async GeneralkeyValueStoreSearch(
    @Body() searchDto: SearchGeneralKeyValueStoreDto,
  ): Promise<BaseResponse<{ items: SearchGeneralKeyValueStoreDto[]; total: number }>> {

    const result = await this.vehicleService.GeneralkeyValueStoreSearch(searchDto);
    return ResponseFactory.success(result, 'General Key Value Store Search results retrieved successfully');
  }


  // //--------------- branch + address---------------------------------

  //  @Post('branch')
  // @ApiOperation({ summary: 'Create a new branch with address' })
  // @ApiResponse({ status: 201, description: 'Branch created successfully', type: BaseResponse })
  // async createBranch(@Body() dto: CreateBranchWithAddressDto): Promise<BaseResponse<any>> {
  //   console.log('Creating branch:', dto);
  //   const branch = await this.vehicleService.createBranch(dto);
  //   return ResponseFactory.created(branch, 'Branch created successfully');
  // }

  // @Get('branch/:iplBankBranchId')
  // @ApiOperation({ summary: 'Get branch by ID' })
  // @ApiResponse({ status: 200, description: 'Branch retrieved successfully', type: BaseResponse })
  // async getBranch(@Param('iplBankBranchId') iplBankBranchId: string): Promise<BaseResponse<any>> {
  //   const branch = await this.vehicleService.getBranch(iplBankBranchId);
  //   return ResponseFactory.success(branch, 'Branch retrieved successfully');
  // }

  // @Put('branch/:iplBankBranchId')
  // @ApiOperation({ summary: 'Update branch with address by ID' })
  // @ApiResponse({ status: 200, description: 'Branch updated successfully', type: BaseResponse })
  // async updateBranch(
  //   @Param('iplBankBranchId') iplBankBranchId: string,
  //   @Body() dto: UpdateBranchWithAddressDto
  // ): Promise<BaseResponse<any>> {
  //   const updatedBranch = await this.vehicleService.updateBranch({ ...dto, iplBankBranchId });
  //   return ResponseFactory.success(updatedBranch, 'Branch updated successfully');
  // }

  // @Get('branches')
  // @ApiOperation({ summary: 'List all branches with pagination' })
  // @ApiResponse({ status: 200, description: 'Branches retrieved successfully', type: BaseResponse })
  // async listBranches(@Query() query: PaginationDto): Promise<BaseResponse<any>> {
  //   const { page = 1, limit = 10 } = query;
  //   const { items, total, currentPage, totalPages } = await this.vehicleService.listBranches({ page, limit });
  //   return ResponseFactory.success({ items, total, page: currentPage, limit, totalPages }, 'Branches retrieved successfully');
  // }

  // @Delete('branch/:iplBankBranchId')
  // @ApiOperation({ summary: 'Delete branch by ID' })
  // @ApiResponse({ status: 200, description: 'Branch deleted successfully', type: BaseResponse })
  // async deleteBranch(@Param('iplBankBranchId') iplBankBranchId: string): Promise<BaseResponse<null>> {
  //   await this.vehicleService.deleteBranch(iplBankBranchId);
  //   return ResponseFactory.success(null, 'Branch deleted successfully');
  // }


  //-------------------------- General Bank --------------------------------------------------------

  @Post("motor/general_bank")
@ApiOperation({ summary: "Create a new bank" })
@ApiTags('General Bank')
@ApiResponse({ status: 201, description: "Bank created successfully", type: BaseResponse<CreateGeneralBankDto> })
async createBank(@Body() dto: CreateGeneralBankDto): Promise<BaseResponse<CreateGeneralBankDto>> {
  const bodyType = await this.vehicleService.createGeneralBank(dto);
  return ResponseFactory.created(bodyType, "Bank created successfully");
}

@Get("motor/general_bank/:iplBankId")
@ApiOperation({ summary: "Get a body type by ID" })
@ApiTags('General Bank')
@ApiResponse({ status: 200, description: "Body type retrieved successfully", type: BaseResponse<CreateGeneralBankDto> })
async getGeneralBank(@Param("iplBankId") iplBankId: string): Promise<BaseResponse<CreateGeneralBankDto>> {
  const generalbank = await this.vehicleService.getGeneralBank(iplBankId);
  return ResponseFactory.success(generalbank, "Body type retrieved successfully");
}

@Put("motor/general_bank/:iplBankId")
@ApiOperation({ summary: "Update a bank by ID" })
@ApiTags('General Bank')
@ApiResponse({ status: 200, description: "bank updated successfully", type: BaseResponse<UpdateBodyTypeDto> })
async updateGeneralBank(@Param("iplBankId") iplBankId: string, @Body() dto: UpdateBodyTypeDto): Promise<BaseResponse<UpdateBodyTypeDto>> {
  const updatedBodyType = await this.vehicleService.updateGeneralBank({ ...dto, iplBankId });
  return ResponseFactory.success(updatedBodyType, "Bank updated successfully");
}

@Get("motor/general_bank")
@ApiOperation({ summary: "List all general Bank with pagination" })
@ApiTags('General Bank')
@ApiResponse({
  status: 200,
  description: "general bank retrieved successfully",
  type: BaseResponse,
})
async listGeneralBank(@Query() query: PaginationDto): Promise<BaseResponse<any>> {
  const { page = 1, limit = 10 } = query;
  const { items, total, currentPage, totalPages } = await this.vehicleService.listGeneralBank({ page, limit });

  return ResponseFactory.success(
    { items, total, page: currentPage, limit, totalPages },
    "Bank retrieved successfully"
  );
}

@Delete("motor/general_bank/:iplBankId")
@ApiOperation({ summary: "Delete a bank by ID" })
@ApiTags('General Bank')
@ApiResponse({ status: 200, description: "bank deleted successfully", type: BaseResponse<null> })
async deleteBank(@Param("iplBankId") iplBankId: string): Promise<BaseResponse<null>> {
  await this.vehicleService.deleteBodyType(iplBankId);
  return ResponseFactory.success(null, "bank deleted successfully");
}


  //--------------- branch + address---------------------------------

   @Post('branch')
  @ApiOperation({ summary: 'Create a new branch with address' })
  @ApiResponse({ status: 201, description: 'Branch created successfully', type: BaseResponse })
  async createBranch(@Body() dto: CreateBranchWithAddressDto): Promise<BaseResponse<any>> {
    console.log('Creating branch:', dto);
    const branch = await this.vehicleService.createBranch(dto);
    return ResponseFactory.created(branch, 'Branch created successfully');
  }

  @Get('branch/:iplBankBranchId')
  @ApiOperation({ summary: 'Get branch by ID' })
  @ApiResponse({ status: 200, description: 'Branch retrieved successfully', type: BaseResponse })
  async getBranch(@Param('iplBankBranchId') iplBankBranchId: string): Promise<BaseResponse<any>> {
    const branch = await this.vehicleService.getBranch(iplBankBranchId);
    return ResponseFactory.success(branch, 'Branch retrieved successfully');
  }

  @Put('branch/:iplBankBranchId')
  @ApiOperation({ summary: 'Update branch with address by ID' })
  @ApiResponse({ status: 200, description: 'Branch updated successfully', type: BaseResponse })
  async updateBranch(
    @Param('iplBankBranchId') iplBankBranchId: string,
    @Body() dto: UpdateBranchWithAddressDto
  ): Promise<BaseResponse<any>> {
    const updatedBranch = await this.vehicleService.updateBranch({ ...dto, iplBankBranchId });
    return ResponseFactory.success(updatedBranch, 'Branch updated successfully');
  }

  @Get('branches')
  @ApiOperation({ summary: 'List all branches with pagination' })
  @ApiResponse({ status: 200, description: 'Branches retrieved successfully', type: BaseResponse })
  async listBranches(@Query() query: PaginationDto): Promise<BaseResponse<any>> {
    const { page = 1, limit = 10 } = query;
    const { items, total, currentPage, totalPages } = await this.vehicleService.listBranches({ page, limit });
    return ResponseFactory.success({ items, total, page: currentPage, limit, totalPages }, 'Branches retrieved successfully');
  }

  @Delete('branch/:iplBankBranchId')
  @ApiOperation({ summary: 'Delete branch by ID' })
  @ApiResponse({ status: 200, description: 'Branch deleted successfully', type: BaseResponse })
  async deleteBranch(@Param('iplBankBranchId') iplBankBranchId: string): Promise<BaseResponse<null>> {
    await this.vehicleService.deleteBranch(iplBankBranchId);
    return ResponseFactory.success(null, 'Branch deleted successfully');
  }


  //-------------------------- General Bank --------------------------------------------------------

//   @Post("motor/general_bank")
// @ApiOperation({ summary: "Create a new bank" })
// @ApiTags('General Bank')
// @ApiResponse({ status: 201, description: "Bank created successfully", type: BaseResponse<CreateGeneralBankDto> })
// async createBank(@Body() dto: CreateGeneralBankDto): Promise<BaseResponse<CreateGeneralBankDto>> {
//   const bodyType = await this.vehicleService.createGeneralBank(dto);
//   return ResponseFactory.created(bodyType, "Bank created successfully");
// }

// @Get("motor/general_bank/:iplBankId")
// @ApiOperation({ summary: "Get a body type by ID" })
// @ApiTags('General Bank')
// @ApiResponse({ status: 200, description: "Body type retrieved successfully", type: BaseResponse<CreateGeneralBankDto> })
// async getGeneralBank(@Param("iplBankId") iplBankId: string): Promise<BaseResponse<CreateGeneralBankDto>> {
//   const generalbank = await this.vehicleService.getGeneralBank(iplBankId);
//   return ResponseFactory.success(generalbank, "Body type retrieved successfully");
// }

// @Put("motor/general_bank/:iplBankId")
// @ApiOperation({ summary: "Update a bank by ID" })
// @ApiTags('General Bank')
// @ApiResponse({ status: 200, description: "bank updated successfully", type: BaseResponse<UpdateBodyTypeDto> })
// async updateGeneralBank(@Param("iplBankId") iplBankId: string, @Body() dto: UpdateBodyTypeDto): Promise<BaseResponse<UpdateBodyTypeDto>> {
//   const updatedBodyType = await this.vehicleService.updateGeneralBank({ ...dto, iplBankId });
//   return ResponseFactory.success(updatedBodyType, "Bank updated successfully");
// }

// @Get("motor/general_bank")
// @ApiOperation({ summary: "List all general Bank with pagination" })
// @ApiTags('General Bank')
// @ApiResponse({
//   status: 200,
//   description: "general bank retrieved successfully",
//   type: BaseResponse,
// })
// async listGeneralBank(@Query() query: PaginationDto): Promise<BaseResponse<any>> {
//   const { page = 1, limit = 10 } = query;
//   const { items, total, currentPage, totalPages } = await this.vehicleService.listGeneralBank({ page, limit });

//   return ResponseFactory.success(
//     { items, total, page: currentPage, limit, totalPages },
//     "Bank retrieved successfully"
//   );
// }

// @Delete("motor/general_bank/:iplBankId")
// @ApiOperation({ summary: "Delete a bank by ID" })
// @ApiTags('General Bank')
// @ApiResponse({ status: 200, description: "bank deleted successfully", type: BaseResponse<null> })
// async deleteBank(@Param("iplBankId") iplBankId: string): Promise<BaseResponse<null>> {
//   await this.vehicleService.deleteBodyType(iplBankId);
//   return ResponseFactory.success(null, "bank deleted successfully");
// }


    // Create General Financer
  @Post("motor/general-financer-list-master")
  @ApiOperation({ summary: "Create a  General Financer List Master" })
  @ApiTags('General Financer List Master')
  @ApiResponse({
    status: 201,
    description: "General Financer List Master created successfully",
    type: BaseResponse<GeneralFinancerList>,
  })
  async CreateGeneralFinancerListMaster(
    @Body() dto: CreateGeneralFinancerListDto
  ): Promise<BaseResponse<GeneralFinancerList>> {
    const financer = await this.vehicleService.CreateGeneralFinancerListMaster(dto);
    return ResponseFactory.created(financer, "General Financer List Master created successfully");
  }

  // List all General Financer List Master (without pagination)
  @Get("motor/general-financer-list-master-all")
  @ApiOperation({ summary: "List all General Financer List Master" })
  @ApiTags('General Financer List Master')
  @ApiResponse({
    status: 200,
    description: "General Financer List Master retrieved successfully",
    type: BaseResponse<GeneralFinancerList[]>,
  })
  async ListGeneralFinancerListMasterAll(): Promise<BaseResponse<GeneralFinancerList[]>> {
    const list = await this.vehicleService.ListGeneralFinancerListMasterAll();
    return ResponseFactory.success(list, "General Financer List Master retrieved successfully");
  }

  // Get Financer List Master by ID
  @Get("motor/general-financer-list-master/:id")
  @ApiOperation({ summary: "Get a General Financer List Master by ID" })
  @ApiTags('General Financer List Master')
  @ApiResponse({
    status: 200,
    description: "General Financer List Master retrieved successfully",
    type: BaseResponse<GeneralFinancerList>,
  })
  async GetGeneralFinancerListMaster(
    @Param("id") id: string
  ): Promise<BaseResponse<GeneralFinancerList>> {
    const keyValue = await this.vehicleService.GetGeneralFinancerListMaster(id);
    return ResponseFactory.success(keyValue, "General Financer List Master successfully");
  }

  // List General Financer List Master with pagination
  @Post("motor/general-financer-list-master-list")
  @ApiOperation({ summary: "General Financer List Master with pagination" })
  @ApiTags('General Financer List Master')
  @ApiResponse({
    status: 200,
    description: "General Financer List Master retrieved successfully",
    type: BaseResponse<{ items: GeneralFinancerList[]; total: number }>,
  })

  async listGeneralFinancerListMaster(
    @Body() dto: ListGeneralFinancerListDto
  ): Promise<BaseResponse<{ items: GeneralFinancerList[]; total: number }>> {
    const { page, limit } = dto;
    const result = await this.vehicleService.listGeneralFinancerListMaster(page, limit);
    return ResponseFactory.success(result, "General Financer List Master retrieved successfully");
  }

  // Update General Financer List Master
  @Put("motor/general-financer-list-master-update/:id")
  @ApiOperation({ summary: "Update a Financer List Master by ID" })
  @ApiTags('General Financer List Master')
  @ApiResponse({
    status: 200,
    description: "Financer List Master updated successfully",
    type: BaseResponse<GeneralFinancerList>,
  })
  async updateGeneralFinancerListMaster(
    @Param("id") id: string,
    @Body() dto: UpdateGeneralFinancerListDto
  ): Promise<BaseResponse<GeneralFinancerList>> {
    const updated = await this.vehicleService.updateGeneralFinancerListMaster({ ...dto, id });
    return ResponseFactory.success(updated, "Financer List Master  updated successfully");
  }

  // Delete General  Finacer List Master
  @Delete("motor/general-financer-list-master/:id")
  @ApiOperation({ summary: "Delete a Financer List Master by ID" })
  @ApiTags('General Financer List Master')
  @ApiResponse({
    status: 200,
    description: "General Financer List Master  deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteGeneralFinancerListMaster(
    @Param("id") id: string
  ): Promise<BaseResponse<null>> {
    await this.vehicleService.deleteGeneralFinancerListMaster(id);
    return ResponseFactory.success(null, "General Financer List Master deleted successfully");
  }
  // Financer List Master Search
  @Post("motor/general-financer-list-master-search")
  @ApiOperation({ summary: "Create a General Financer List Master Search" })
  @ApiTags('General Financer List Master')
  @ApiResponse({
    status: 201,
    description: "General Financer List Master Search retrieved successfully",
    type: BaseResponse<GeneralFinancerList>,
  })
  async GeneralFinancerListMasterSearch(
    @Body() searchDto: SearchGeneralFinancerListDto,
  ): Promise<BaseResponse<{ items: SearchGeneralFinancerListDto[]; total: number }>> {

    const result = await this.vehicleService.GeneralFinancerListMasterSearch(searchDto);
    return ResponseFactory.success(result, 'General Financer List Master results retrieved successfully');
  }

   // Create General Addons
  @Post("motor/general-addons")
  @ApiOperation({ summary: "Create a  Addons" })
  @ApiTags('General Addons')
  @ApiResponse({
    status: 201,
    description: "General Addons created successfully",
    type: BaseResponse<GeneralAddonsValue>,
  })
  async CreateGeneralAddons(
    @Body() dto: CreateAddonsDto
  ): Promise<BaseResponse<GeneralAddonsValue>> {
    const addons = await this.vehicleService.CreateGeneralAddons(dto);
    return ResponseFactory.created(addons, "General Addons created successfully");
  }

  // List all General Addons (without pagination)
  @Get("motor/general-addons-list-all")
  @ApiOperation({ summary: "List all General Addons" })
  @ApiTags('General Addons')
  @ApiResponse({
    status: 200,
    description: "General Addons retrieved successfully",
    type: BaseResponse<GeneralAddonsValue[]>,
  })
  async ListGeneralAddonsAll(): Promise<BaseResponse<GeneralAddonsValue[]>> {
    const list = await this.vehicleService.ListGeneralAddonsAll();
    return ResponseFactory.success(list, "General Addons retrieved successfully");
  }

  // Get Addons by ID
  @Get("motor/general-addons/:id")
  @ApiOperation({ summary: "Get a General Addons by ID" })
  @ApiTags('General Addons')
  @ApiResponse({
    status: 200,
    description: "General Addons retrieved successfully",
    type: BaseResponse<GeneralAddonsValue>,
  })
  async GetGeneralAddons(
    @Param("id") id: string
  ): Promise<BaseResponse<GeneralAddonsValue>> {
    const keyValue = await this.vehicleService.GetGeneralAddons(id);
    return ResponseFactory.success(keyValue, "General Addons  Master successfully");
  }

  // List General Addons with pagination
  @Post("motor/general-addons-list")
  @ApiOperation({ summary: "General Addons with pagination" })
  @ApiTags('General Addons')
  @ApiResponse({
    status: 200,
    description: "General Addons retrieved successfully",
    type: BaseResponse<{ items: GeneralAddonsValue[]; total: number }>,
  })

  async listGeneralAddons(
    @Body() dto: ListAddonsDto
  ): Promise<BaseResponse<{ items: GeneralAddonsValue[]; total: number }>> {
    const { page, limit } = dto;
    const result = await this.vehicleService.listGeneralAddons(page, limit);
    return ResponseFactory.success(result, "General Addons retrieved successfully");
  }

  // Update General Addons
  @Put("motor/general-addons-update/:id")
  @ApiOperation({ summary: "Update a Addons by ID" })
  @ApiTags('General Addons')
  @ApiResponse({
    status: 200,
    description: "Addons updated successfully",
    type: BaseResponse<GeneralAddonsValue>,
  })
  async updateGeneralAddons(
    @Param("id") id: string,
    @Body() dto: UpdateAddonsDto
  ): Promise<BaseResponse<GeneralAddonsValue>> {
    const updated = await this.vehicleService.updateGeneralAddons({ ...dto, id });
    return ResponseFactory.success(updated, "Addons  updated successfully");
  }

  // Delete General  Addons
  @Delete("motor/general-addons-master/:id")
  @ApiOperation({ summary: "Delete a Addons  by ID" })
  @ApiTags('General Addons')
  @ApiResponse({
    status: 200,
    description: "General Addons  deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteGeneralAddons(
    @Param("id") id: string
  ): Promise<BaseResponse<null>> {
    await this.vehicleService.deleteGeneralAddons(id);
    return ResponseFactory.success(null, "General Addons deleted successfully");
  }
  // Addons Search
  @Post("motor/general-addons-search")
  @ApiOperation({ summary: "Create a General Addons Search" })
  @ApiTags('General Addons')
  @ApiResponse({
    status: 201,
    description: "General Addons Search retrieved successfully",
    type: BaseResponse<GeneralAddonsValue>,
  })
  async GeneralAddonsSearch(
    @Body() searchDto: SearchAddonsDto,
  ): Promise<BaseResponse<{ items: SearchGeneralFinancerListDto[]; total: number }>> {

    const result = await this.vehicleService.GeneralAddonsSearch(searchDto);
    return ResponseFactory.success(result, 'General Addons results retrieved successfully');
  }

}
