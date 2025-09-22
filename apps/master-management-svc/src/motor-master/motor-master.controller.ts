import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { MotorMasterService } from './motor-master.service';
import { CreateMakeDto, UpdateMakeDto} from './dtos/motor-make.dto';
import { CreateModelDto, UpdateModelDto} from './dtos/motor-model.dto';
import { CreateVariantDto, UpdateVariantDto } from './dtos/motor-variant.dto';
import { BulkUploadService } from '@app/shared/uploads/bulk-upload/bulk-upload.service';
import { CreateBodyStyleDto, UpdateBodyStyleDto } from './dtos/motor-body-style.dto';
import { CreateBodyTypeDto, UpdateBodyTypeDto } from './dtos/motor-body-type.dto';
import { CreateInsurerDto, UpdateInsurerDto } from './dtos/insurer-master.dto';

@Controller()
export class MotorMasterController {
  constructor( private readonly vehicleService: MotorMasterService,
         private readonly bulkUploadService: BulkUploadService,

   ) {}

  @GrpcMethod('MasterManagementService', 'CreateMake')
  async createMake(data: CreateMakeDto) {
    return this.vehicleService.createMake(data);
  }

  @GrpcMethod('MasterManagementService', 'GetMake')
  async getMake(data: { iplMakeId: string }) {
    return this.vehicleService.getMake(data.iplMakeId);
  }

  @GrpcMethod('MasterManagementService', 'UpdateMake')
  async updateMake(data: { iplMakeId: string } & UpdateMakeDto) {
    return this.vehicleService.updateMake(data);
  }

  @GrpcMethod('MasterManagementService', 'ListMakes')
  async listMakes(_: {}) {
    return this.vehicleService.listMakes();
  }

  @GrpcMethod('MasterManagementService', 'DeleteMake')
  deleteMake(data: { iplMakeId: string }) { 
    this.vehicleService.deleteMake(data.iplMakeId); return {}; 
  }
    
  @GrpcMethod('MasterManagementService', 'CreateModel')
  async createModel(data: CreateModelDto) {
    return this.vehicleService.createModel(data);
  }

  @GrpcMethod('MasterManagementService', 'GetModel')
  async getModel(data: { iplModelId: string }) {
    return this.vehicleService.getModel(data.iplModelId);
  }

  @GrpcMethod('MasterManagementService', 'UpdateModel')
  async updateModel(data: { iplModelId: string } & UpdateModelDto) {
    return this.vehicleService.updateModel(data);
  }

  @GrpcMethod('MasterManagementService', 'ListModels')
  async listModels(_: {}) {
    return this.vehicleService.listModels();
  }

  @GrpcMethod('MasterManagementService', 'DeleteModel')
  async deleteModel(data: { iplModelId: string }) {
    await this.vehicleService.deleteModel(data.iplModelId);
    return {};
  }
  
  @GrpcMethod('MasterManagementService', 'CreateVariant')
  async createVariant(data: CreateVariantDto) {
    return this.vehicleService.createVariant(data);
  }

  @GrpcMethod('MasterManagementService', 'GetVariant')
  async getVariant(data: { iplVariantId: string }) {
    return this.vehicleService.getVariant(data.iplVariantId);
  }

  @GrpcMethod('MasterManagementService', 'UpdateVariant')
  async updateVariant(data: { iplVariantId: string } & UpdateVariantDto) {
    return this.vehicleService.updateVariant(data);
  }

  @GrpcMethod('MasterManagementService', 'ListVariants')
  async listVariants(_: {}) {
    return this.vehicleService.listVariants();
  }

  @GrpcMethod('MasterManagementService', 'DeleteVariant')
  async deleteVariant(data: { iplVariantId: string }) {
    await this.vehicleService.deleteVariant(data.iplVariantId);
    return {};
  }

  @GrpcMethod('MasterManagementService', 'ParseVehicle')
  async parseVehicle(data: { query: string; top_k?: number }) {
    const topK = data.top_k || 1;
    
    
    const mmvs = await this.vehicleService.parseVehicle(data.query, topK);
    
    return mmvs;
  }







  // ---------------- BODY STYLE ----------------
  @GrpcMethod('MasterManagementService', 'CreateBodyStyle')
  async createBodyStyle(data: CreateBodyStyleDto) {
    return this.vehicleService.createBodyStyle(data);
  }

  @GrpcMethod('MasterManagementService', 'GetBodyStyle')
  async getBodyStyle(data: { iplBodyStyleId: string }) {
    return this.vehicleService.getBodyStyle(data.iplBodyStyleId);
  }

  @GrpcMethod('MasterManagementService', 'UpdateBodyStyle')
  async updateBodyStyle(data: { iplBodyStyleId: string } & UpdateBodyStyleDto) {
    return this.vehicleService.updateBodyStyle(data);
  }

@GrpcMethod('MasterManagementService', 'ListBodyStyles')
async listBodyStyle(data: { page: number; limit: number }) {
  const page = data.page || 1;
  const limit = data.limit || 10;

  const { items, totalItems } = await this.vehicleService.listBodyStyle(page, limit);

  const totalPages = Math.ceil(totalItems / limit);

  return {
    items,
    totalItems,
    totalPages,
    currentPage: page,
  };
}
  @GrpcMethod('MasterManagementService', 'DeleteBodyStyle')
  async deleteBodyStyle(data: { iplBodyStyleId: string }) {
    await this.vehicleService.deleteBodyStyle(data.iplBodyStyleId);
    return {};
  }

  // ---------------- BODY TYPE ----------------
  @GrpcMethod('MasterManagementService', 'CreateBodyType')
  async createBodyType(data: CreateBodyTypeDto) {
    return this.vehicleService.createBodyType(data);
  }

  @GrpcMethod('MasterManagementService', 'GetBodyType')
  async getBodyType(data: { iplBodyTypeId: string }) {
    return this.vehicleService.getBodyType(data.iplBodyTypeId);
  }

  @GrpcMethod('MasterManagementService', 'UpdateBodyType')
  async updateBodyType(data: { iplBodyTypeId: string } & UpdateBodyTypeDto) {
    return this.vehicleService.updateBodyType(data);
  }

@GrpcMethod('MasterManagementService', 'ListBodyType')
async listBodyType(data: { page: number; limit: number }) {
  const page = data.page || 1;
  const limit = data.limit || 10;

  const { items, totalItems } = await this.vehicleService.listBodyStyle(page, limit);

  const totalPages = Math.ceil(totalItems / limit);

  return {
    items,
    totalItems,
    totalPages,
    currentPage: page,
  };
}
  @GrpcMethod('MasterManagementService', 'DeleteBodyType')
  async deleteBodyType(data: { iplBodyTypeId: string }) {
    await this.vehicleService.deleteBodyType(data.iplBodyTypeId);
    return {};
  }



    // ---------------- Insurer Master ----------------
  @GrpcMethod('MasterManagementService', 'CreateInsurer')
  async createInsurerMaster(data: CreateInsurerDto) {
    return this.vehicleService.createInsurerMaster
    (data);
  }

  @GrpcMethod('MasterManagementService', 'GetInsurer')
  async getInsurerMaster(data: { iplInsurerId: string }) {
    return this.vehicleService.getBodyType(data.iplInsurerId);
  }

  @GrpcMethod('MasterManagementService', 'UpdateInsurer')
  async updateInsurerMaster(data: { iplInsurerId: string } & UpdateInsurerDto) {
    return this.vehicleService.updateInsurerMaster(data);
  }

@GrpcMethod('MasterManagementService', 'ListInsurers')
async listInsurerMaster(data: { page: number; limit: number }) {
  const page = data.page || 1;
  const limit = data.limit || 10;

  const { items, totalItems } = await this.vehicleService.listInsurerMaster(page, limit);

  const totalPages = Math.ceil(totalItems / limit);

  return {
    items,
    totalItems,
    totalPages,
    currentPage: page,
  };
}
  @GrpcMethod('MasterManagementService', 'DeleteInsurer')
  async deleteInsurerMaster(data: { iplInsurerId: string }) {
    await this.vehicleService.deleteInsurerMaster(data.iplInsurerId);
    return {};
  }


  @GrpcMethod('MasterManagementService', 'BulkUpload')
  async bulkUpload(data: { entity: string; filename: string; file: Buffer }) {
    const { entity, file } = data;

    const result = await this.bulkUploadService.handleUpload(entity, {
      originalname: data.filename,
      buffer: file,
    } as Express.Multer.File);

    return {
      success: true,
      message: `${result.count} records inserted for ${entity}`,
      insertedCount: result.count,
    };
  }
}
