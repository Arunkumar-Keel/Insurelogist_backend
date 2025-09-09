import { Injectable } from '@nestjs/common';
import { CreateMakeDto, UpdateMakeDto} from './dtos/motor-make.dto';
import { CreateModelDto, UpdateModelDto} from './dtos/motor-model.dto';
import { CreateVariantDto, UpdateVariantDto } from './dtos/motor-variant.dto';
import { VehicleMake } from './interfaces/motor-make.interface';
import { VehicleModel } from './interfaces/motor-model.interface';
import { VehicleVariant } from './interfaces/motor-variant.interface';

@Injectable()
export class MotorMasterService {
  private makes = new Map<string, VehicleMake>();
  private models = new Map<string, VehicleModel>();
  private variants = new Map<string, VehicleVariant>();

  // ------------------- Make -------------------
  createMake(dto: CreateMakeDto): VehicleMake {
    const make: VehicleMake = { ...dto, status: true };
    this.makes.set(dto.iplMakeId, make);
    return make;
  }

  getMake(iplMakeId: string): VehicleMake | undefined{
    return this.makes.get(iplMakeId);
  }

  listMakes(): VehicleMake[] {
    return Array.from(this.makes.values());
  }

updateMake(dto: { iplMakeId: string } & UpdateMakeDto): VehicleMake | undefined {
  const make = this.makes.get(dto.iplMakeId);
  if (!make) return undefined;
  const updated = { ...make, ...dto };
  this.makes.set(dto.iplMakeId, updated);
  return updated;
}

  deleteMake(iplMakeId: string) {
    return this.makes.delete(iplMakeId);
  }

  // ------------------- Model -------------------
  createModel(dto: CreateModelDto): VehicleModel {
    const model: VehicleModel = { ...dto, status: true };
    this.models.set(dto.iplModelId, model);
    return model;
  }

  getModel(iplModelId: string): VehicleModel | undefined {
    return this.models.get(iplModelId);
  }

  listModels(): VehicleModel[] {
    return Array.from(this.models.values());
  }

  updateModel(dto: {iplModelId:string} & UpdateModelDto): VehicleModel | undefined {
    const model = this.models.get(dto.iplModelId);
    if (!model) return undefined;
    const updated = { ...model, ...dto };
    this.models.set(dto.iplModelId, updated);
    return updated;
  }

  deleteModel(iplModelId: string) {
    return this.models.delete(iplModelId);
  }

  // ------------------- Variant -------------------
  createVariant(dto: CreateVariantDto): VehicleVariant {
    const variant: VehicleVariant = { ...dto, status: true };
    this.variants.set(dto.iplVariantId, variant);
    return variant;
  }

  getVariant(iplVariantId: string): VehicleVariant | undefined {
    return this.variants.get(iplVariantId);
  }

  listVariants(): VehicleVariant[] {
    return Array.from(this.variants.values());
  }

  updateVariant(dto: {iplVariantId: string} & UpdateVariantDto): VehicleVariant | undefined {
    const variant = this.variants.get(dto.iplVariantId);
    if (!variant) return undefined;
    const updated = { ...variant, ...dto };
    this.variants.set(dto.iplVariantId, updated);
    return updated;
  }

  deleteVariant(iplVariantId: string) {
    return this.variants.delete(iplVariantId);
  }
}
