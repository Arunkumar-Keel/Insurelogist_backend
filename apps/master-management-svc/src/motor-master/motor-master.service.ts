import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateMakeDto, UpdateMakeDto} from './dtos/motor-make.dto';
import { CreateModelDto, UpdateModelDto} from './dtos/motor-model.dto';
import { CreateVariantDto, UpdateVariantDto } from './dtos/motor-variant.dto';
import { VehicleMake } from './interfaces/motor-make.interface';
import { VehicleModel } from './interfaces/motor-model.interface';
import { VehicleVariant } from './interfaces/motor-variant.interface';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MotorMasterService {
  constructor(    
    private readonly prisma: PrismaService
  ) {}
  private makes = new Map<string, VehicleMake>();
  private models = new Map<string, VehicleModel>();
  private variants = new Map<string, VehicleVariant>();

  async createMake(dto: CreateMakeDto) {    
    return this.prisma.vehicleMake.create({
      data: {
        iplMakeId: dto.iplMakeId,
        name: dto.name,
        logo: dto.logo,
        iplVehicleCategoryId: dto.iplVehicleCategoryId,
        status: dto.status ?? true,
      },
    });
  }

  async getMake(iplMakeId: string) {
    const make = await this.prisma.vehicleMake.findUnique({
      where: { iplMakeId },
    });
    if (!make) throw new NotFoundException(`Make with ID ${iplMakeId} not found`);
    return make;
  }

  async updateMake(dto: { iplMakeId: string } & UpdateMakeDto) {
    const existingMake = await this.prisma.vehicleMake.findUnique({
      where: { iplMakeId: dto.iplMakeId },
    });
    if (!existingMake) throw new NotFoundException(`Make with ID ${dto.iplMakeId} not found`);

    return this.prisma.vehicleMake.update({
      where: { iplMakeId: dto.iplMakeId },
      data: {
        name: dto.name ?? existingMake.name,
        logo: dto.logo ?? existingMake.logo,
        iplVehicleCategoryId: dto.iplVehicleCategoryId ?? existingMake.iplVehicleCategoryId,
        status: dto.status ?? existingMake.status,
      },
    });
  }

  async listMakes() {  
    const makes = await this.prisma.vehicleMake.findMany();
    
    if (makes.length === 0) throw new NotFoundException('No makes found');
    
    return {items: makes} ;
  }

  async deleteMake(iplMakeId: string) {
    
    const existingMake = await this.prisma.vehicleMake.findUnique({
      where: { iplMakeId },
    });
    
    if (!existingMake) throw new NotFoundException(`Make with ID ${iplMakeId} not found`);

    await this.prisma.vehicleMake.delete({
      where: { iplMakeId },
    });

    return { message: `Make with ID ${iplMakeId} deleted successfully` };
  }
  
  async createModel(dto: CreateModelDto) {
    return this.prisma.vehicleModel.create({ data: dto });
  }

  async getModel(iplModelId: string) {
    const model = await this.prisma.vehicleModel.findUnique({ where: { iplModelId } });
    if (!model) throw new NotFoundException(`Model with ID ${iplModelId} not found`);
    return model;
  }

  async updateModel(dto: { iplModelId: string } & UpdateModelDto) {
    const existing = await this.prisma.vehicleModel.findUnique({ where: { iplModelId: dto.iplModelId } });
    if (!existing) throw new NotFoundException(`Model with ID ${dto.iplModelId} not found`);
    return this.prisma.vehicleModel.update({
      where: { iplModelId: dto.iplModelId },
      data: { ...dto },
    });
  }

  async listModels() {
    const models = await this.prisma.vehicleModel.findMany();
    if (!models.length) throw new NotFoundException("No models found");
    return { items: models };
  }

  async deleteModel(iplModelId: string) {
    const existing = await this.prisma.vehicleModel.findUnique({ where: { iplModelId } });
    if (!existing) throw new NotFoundException(`Model with ID ${iplModelId} not found`);
    await this.prisma.vehicleModel.delete({ where: { iplModelId } });
    return {};
  }
  
  async createVariant(dto: CreateVariantDto) {
    return this.prisma.vehicleVariant.create({ 
      data: dto 
    });
  }

  async getVariant(iplVariantId: string) {
    const variant = await this.prisma.vehicleVariant.findUnique({ where: { iplVariantId } });
    if (!variant) throw new NotFoundException(`Variant with ID ${iplVariantId} not found`);
    return variant;
  }

  async updateVariant(dto: { iplVariantId: string } & UpdateVariantDto) {
    const existing = await this.prisma.vehicleVariant.findUnique({ where: { iplVariantId: dto.iplVariantId } });
    if (!existing) throw new NotFoundException(`Variant with ID ${dto.iplVariantId} not found`);
    return this.prisma.vehicleVariant.update({
      where: { iplVariantId: dto.iplVariantId },
      data: { ...dto },
    });
  }

  async listVariants() {
    const variants = await this.prisma.vehicleVariant.findMany();
    if (!variants.length) throw new NotFoundException("No variants found");
    return { items: variants };
  }

  async deleteVariant(iplVariantId: string) {
    const existing = await this.prisma.vehicleVariant.findUnique({ where: { iplVariantId } });
    if (!existing) throw new NotFoundException(`Variant with ID ${iplVariantId} not found`);
    await this.prisma.vehicleVariant.delete({ where: { iplVariantId } });
    return {};
  }

  async parseVehicle(query: string, topK = 1) {
    function normalizeForSearch(s: string): string {
      return (s || '')
        .toLowerCase()
        .replace(/[^a-z0-9 ]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    }

    const normalized = normalizeForSearch(query);

    console.log(`Normalized query: "${normalized}", query: "${query}"`);
    

    const sql = `
      SELECT v.ipl_variant_id, v.name AS variant,
             md.name AS model, mk.name AS make,
             similarity(v."normalized_mmv", $1) AS score
      FROM "motor_variant" v
      JOIN "motor_model" md ON md.ipl_model_id = v.ipl_model_id
      JOIN "motor_make" mk ON mk.ipl_make_id = md.ipl_make_id
      ORDER BY score DESC
      LIMIT $2;
    `;

    const rows: any[] = await this.prisma.$queryRawUnsafe(sql, normalized, topK);    

    const candidates = rows.map(r => ({
      make: r.make,
      model: r.model,
      variant: r.variant,
      confidence: parseFloat(r.score) || 0,
    }));

    return { candidates: candidates };
  }
}
