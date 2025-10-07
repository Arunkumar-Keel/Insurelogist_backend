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
import { CreateGeneralBankDto } from './dtos/general-bank.dto';
import { CreateBranchWithAddressDto, UpdateBranchWithAddressDto } from './dtos/branch-address-map.dto';
import { LocalProvider } from '@app/shared/uploads/file-upload/providers/local.provider';
import { FileUploadEngine } from '@app/shared/uploads/file-upload/file-upload.engine';

@ApiTags("Master Management")
@Controller("reference")
export class MasterManagementController {
  constructor(private readonly vehicleService: MasterManagementService) { }

  @Post("motor/make")
  @ApiOperation({ summary: "Create a new make" })
  @ApiTags('Make')
    @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('logo'))
  @ApiResponse({
    status: 201,
    description: "Make created successfully",
    type: BaseResponse<CreateMakeDto>,
  })
  async createMake(
        @UploadedFile() logo: Express.Multer.File,
    @Body() dto: CreateMakeDto
  ): Promise<BaseResponse<CreateMakeDto>> {
         console.log('--- Request Body ---');
  console.log(dto); // Logs all fields sent in body
     const uploadEngine = new FileUploadEngine(
      new LocalProvider()
      // Or use S3:
      // new S3Provider(bucket, accessKeyId, secretKey, region)
    );
        let logoPath: string | undefined;
 
    if (logo) {
      const uploaded = await uploadEngine.upload(
        logo.buffer,
        logo.originalname,
        logo.mimetype,
      );
      logoPath = uploaded.url;
    }

    const make = await this.vehicleService.createMake({ ...dto, logo: logoPath });
    return ResponseFactory.created(make, 'Make created successfully');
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

  @Post('/motor/master/bulkUpload/:entity')
  @ApiOperation({ summary: "bulk data upload" })
  @ApiTags('Bulk Upload Master Management')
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


}