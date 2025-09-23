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
import { CreateGeneralDistrictDto, ListGeneralDistrictDto, UpdateGeneralDistrictDto } from './dtos/motor-general-district.dto';
import { GeneralDistrict } from './interfaces/motor-general-district-value.interface';
import { CreateGeneralBankDto } from './dtos/general-bank.dto';

@ApiTags("Master Management")
@Controller("reference")
export class MasterManagementController {
  constructor(private readonly vehicleService: MasterManagementService) { }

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
  async deleteMake(@Param("iplMakeId") iplMakeId: string): Promise<BaseResponse<null>> {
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
  @ApiResponse({
    status: 201,
    description: "category created successfully",
    type: BaseResponse<CreateKeyValueCategoryDto>,
  })
  async createCategory(
    @Body() dto: CreateKeyValueCategoryDto
  ): Promise<BaseResponse<CreateKeyValueCategoryDto>> {
    const make = await this.vehicleService.createCategory(dto);
    return ResponseFactory.created(make, "category created successfully");
  }

  // KeyValueCategory ListAll

  @Get("motor/category-value-list-all")
  @ApiOperation({ summary: "List all Category key Value" })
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
  @ApiResponse({
    status: 200,
    description: "Category Key Value retrieved successfully",
    type: BaseResponse<CreateKeyValueCategoryDto>,
  })
  async getCategoryKeyValue(
    @Param("id") id: string
  ): Promise<BaseResponse<CreateKeyValueCategoryDto>> {
    const make = await this.vehicleService.getCategoryKeyValue(id);
    return ResponseFactory.success(make, "Category Key Value retrieved successfully");
  }

  @Post("motor/category-value-list")
  @ApiOperation({ summary: "List Category key Values with filters, pagination and sort" })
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
  @ApiResponse({
    status: 200,
    description: "Get Country retrieved successfully",
    type: BaseResponse<CountryValue>,
  })
  async getCountry(
    @Param("id") id: string
  ): Promise<BaseResponse<CountryValue>> {
    const keyValue = await this.vehicleService.getCountry(id);
    return ResponseFactory.success(keyValue, "Country retrieved successfully");
  }

  // List Country with pagination
  @Post("motor/country-list")
  @ApiOperation({ summary: "Country List with pagination" })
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
  @ApiResponse({
    status: 201,
    description: "country retrieved successfully",
    type: BaseResponse<CountryValue>,
  })
  async countrySearch(
    @Body() searchDto: SearchGeneralCountryDto,
  ): Promise<BaseResponse<{ items: SearchCategoryDto[]; total: number }>> {

    const result = await this.vehicleService.countrySearch(searchDto);
    return ResponseFactory.success(result, 'Search results retrieved successfully');
  }


  @Post("motor/general-state-create")
  @ApiOperation({ summary: "Create a new State" })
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
  @ApiResponse({
    status: 200,
    description: "State List retrieved successfully",
    type: BaseResponse<{ items: StateValue[]; total: number }>,
  })

  async listState(
    @Body() dto: ListGeneralStateDto
  ): Promise<BaseResponse<{ items: StateValue[]; total: number }>> {
    const countryList = await this.vehicleService.listState(dto);

    const result = {
      items: countryList,
      total: countryList.length,
    };

    return ResponseFactory.success(result, "State list retrieved successfully");
  }

  // Update State
  @Put("motor/state-update/:id")
  @ApiOperation({ summary: "Update a State by ID" })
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
  @ApiResponse({
    status: 201,
    description: "District created successfully",
    type: BaseResponse<CreateGeneralDistrictDto>,
  })


  async createGeneralDistrict(
    @Body() dto: CreateGeneralDistrictDto
  ): Promise<BaseResponse<GeneralDistrict>> {
    const country = await this.vehicleService.createGeneralDistrict(dto);
    console.log(dto, "arul")
    return ResponseFactory.created(country, "District created successfully");
  }


  // List all District (without pagination)
  @Get("motor/district-list-all")
  @ApiOperation({ summary: "List all  District" })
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
  @ApiResponse({
    status: 200,
    description: "Get District retrieved successfully",
    type: BaseResponse<GeneralDistrict>,
  })
  async getDistrict(
    @Param("id") id: string
  ): Promise<BaseResponse<GeneralDistrict>> {
    const keyValue = await this.vehicleService.getDistrict(id);
    return ResponseFactory.success(keyValue, "District retrieved successfully");
  }

  // List District with pagination
  @Post("motor/district-list")
  @ApiOperation({ summary: "District List with pagination" })
  @ApiResponse({
    status: 200,
    description: "District List retrieved successfully",
    type: BaseResponse<{ items: GeneralDistrict[]; total: number }>,
  })

  async listDistrict(
    @Body() dto: ListGeneralDistrictDto
  ): Promise<BaseResponse<{ items: GeneralDistrict[]; total: number }>> {
    const countryList = await this.vehicleService.listDistrict(dto);

    const result = {
      items: countryList,
      total: countryList.length,
    };

    return ResponseFactory.success(result, "District list retrieved successfully");
  }

  // Update District
  @Put("motor/district-update/:id")
  @ApiOperation({ summary: "Update a District by ID" })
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


  // ------------------- General Bank -------------------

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

}
