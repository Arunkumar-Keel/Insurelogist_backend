import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { MotorMasterService } from './motor-master.service';
import { CreateMakeDto, UpdateMakeDto} from './dtos/motor-make.dto';
import { CreateModelDto, UpdateModelDto} from './dtos/motor-model.dto';
import { CreateVariantDto, UpdateVariantDto } from './dtos/motor-variant.dto';
import { PrismaService } from '../prisma/prisma.service';

@Controller()
export class MotorMasterController {
  constructor(
    private readonly vehicleService: MotorMasterService,
    private readonly prisma: PrismaService
  ) {}


  @GrpcMethod('MasterManagementService', 'CreateMake')
  async createMake(data: CreateMakeDto) {
    const make = await this.prisma.vehicleMake.create({
      data: {
        iplMakeId: data.iplMakeId,
        name: data.name,
        logo: data.logo,
        iplVehicleCategoryId : data.iplVehicleCategoryId,
        status: data.status ?? true,
      },
    });

    return make;
  }
  

  @GrpcMethod('MasterManagementService', 'GetMake')
  getMake(data: { iplMakeId: string }) { return this.vehicleService.getMake(data.iplMakeId); }

  @GrpcMethod('MasterManagementService', 'ListMakes')
  listMakes() { return { items: this.vehicleService.listMakes() }; }

  @GrpcMethod('MasterManagementService', 'UpdateMake')
  updateMake(data: { iplMakeId: string } & UpdateMakeDto) { return this.vehicleService.updateMake(data); }

  @GrpcMethod('MasterManagementService', 'DeleteMake')
  deleteMake(data: { iplMakeId: string }) { this.vehicleService.deleteMake(data.iplMakeId); return {}; }

  // Model
  @GrpcMethod('MasterManagementService', 'CreateModel')
  createModel(data: CreateModelDto) { return this.vehicleService.createModel(data); }

  @GrpcMethod('MasterManagementService', 'GetModel')
  getModel(data: { iplModelId: string }) { return this.vehicleService.getModel(data.iplModelId); }

  @GrpcMethod('MasterManagementService', 'ListModels')
  listModels() { return { items: this.vehicleService.listModels() }; }

  @GrpcMethod('MasterManagementService', 'UpdateModel')
  updateModel(data: {iplModelId:string} & UpdateModelDto) { return this.vehicleService.updateModel(data); }

  @GrpcMethod('MasterManagementService', 'DeleteModel')
  deleteModel(data: { iplModelId: string }) { this.vehicleService.deleteModel(data.iplModelId); return {}; }

  // Variant
  @GrpcMethod('MasterManagementService', 'CreateVariant')
  createVariant(data: CreateVariantDto) { return this.vehicleService.createVariant(data); }

  @GrpcMethod('MasterManagementService', 'GetVariant')
  getVariant(data: { iplVariantId: string }) { return this.vehicleService.getVariant(data.iplVariantId); }

  @GrpcMethod('MasterManagementService', 'ListVariants')
  listVariants() { return { items: this.vehicleService.listVariants() }; }

  @GrpcMethod('MasterManagementService', 'UpdateVariant')
  updateVariant(data: {iplVariantId: string} & UpdateVariantDto) { return this.vehicleService.updateVariant(data); }

  @GrpcMethod('MasterManagementService', 'DeleteVariant')
  deleteVariant(data: { iplVariantId: string }) { this.vehicleService.deleteVariant(data.iplVariantId); return {}; }
}
