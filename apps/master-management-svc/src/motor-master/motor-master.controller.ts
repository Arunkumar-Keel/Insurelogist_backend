import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { MotorMasterService } from './motor-master.service';
import { CreateMakeDto, UpdateMakeDto} from './dtos/motor-make.dto';
import { CreateModelDto, UpdateModelDto} from './dtos/motor-model.dto';
import { CreateVariantDto, UpdateVariantDto } from './dtos/motor-variant.dto';

@Controller()
export class MotorMasterController {
  constructor( private readonly vehicleService: MotorMasterService ) {}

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
}
