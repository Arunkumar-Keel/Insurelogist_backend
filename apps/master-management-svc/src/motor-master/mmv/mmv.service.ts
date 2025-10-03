import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateMakeDto, UpdateMakeDto } from "./dtos/motor-make.dto";
import { CreateModelDto, UpdateModelDto } from "./dtos/motor-model.dto";
import { CreateVariantDto, UpdateVariantDto } from "./dtos/motor-variant.dto";

@Injectable()
export class MmvService {
  constructor(private readonly prisma: PrismaService) {}
  private makeRepo: BaseRepository<
    prisma.MotorMake,
    Prisma.MotorMakeCreateInput,
    Prisma.MotorMakeUpdateInput
  >;
  private modelRepo: BaseRepository<
    MotorModel,
    Prisma.MotorModelCreateInput,
    Prisma.MotorModelUpdateInput
  >;
  private variantRepo: BaseRepository<
    MotorVariant,
    Prisma.MotorVariantCreateInput,
    Prisma.MotorVariantUpdateInput
  >;

  constructor(private readonly prisma: PrismaService) {
    // Initialize base repos with service-specific PrismaService
    this.makeRepo = new BaseRepository(this.prisma, this.prisma.motorMake);
    this.modelRepo = new BaseRepository(this.prisma, this.prisma.motorModel);
    this.variantRepo = new BaseRepository(
      this.prisma,
      this.prisma.motorVariant
    );
  }

  // Example: create a Make
  async createMake(dto: CreateMakeDto) {
    return this.makeRepo.create({
      iplMakeId: "ipl001",
      name: dto.name,
      logo: dto.logo,
      active: dto.active ?? true,
    });
  }

  async getMake(iplMakeId: string) {
    const make = await this.prisma.motorMake.findUnique({
      where: { iplMakeId },
    });
    if (!make)
      throw new NotFoundException(`Make with ID ${iplMakeId} not found`);
    return make;
  }

  async updateMake(dto: { iplMakeId: string } & UpdateMakeDto) {
    const existingMake = await this.prisma.motorMake.findUnique({
      where: { iplMakeId: dto.iplMakeId },
    });
    if (!existingMake)
      throw new NotFoundException(`Make with ID ${dto.iplMakeId} not found`);

    return this.prisma.motorMake.update({
      where: { iplMakeId: dto.iplMakeId },
      data: {
        name: dto.name ?? existingMake.name,
        logo: dto.logo ?? existingMake.logo,
        active: dto.active ?? existingMake.active,
      },
    });
  }

  async listMakes() {
    const makes = await this.prisma.motorMake.findMany();

    if (makes.length === 0) throw new NotFoundException("No makes found");

    return { items: makes };
  }

  async deleteMake(iplMakeId: string) {
    const existingMake = await this.prisma.motorMake.findUnique({
      where: { iplMakeId },
    });

    if (!existingMake)
      throw new NotFoundException(`Make with ID ${iplMakeId} not found`);

    await this.prisma.motorMake.delete({
      where: { iplMakeId },
    });

    return { message: `Make with ID ${iplMakeId} deleted successfully` };
  }

  async createModel(dto: CreateModelDto) {
    const motorMake = await this.prisma.motorMake.findUnique({
      where: { iplMakeId: dto.iplMakeId },
      select: { id: true, iplMakeId: true },
    });

    if (!motorMake) throw new Error("Make not found");

    return this.prisma.motorModel.create({
      data: {
        iplModelId: dto.iplModelId,
        name: dto.name,
        iplVehicleCategoryId: dto.iplVehicleCategoryId,
        iplMakeId: dto.iplMakeId,
        make: { connect: { id: motorMake.id } },
      },
    });
  }

  async getModel(iplModelId: string) {
    const model = await this.prisma.motorModel.findUnique({
      where: { iplModelId },
    });
    if (!model)
      throw new NotFoundException(`Model with ID ${iplModelId} not found`);
    return model;
  }

  async updateModel(dto: { iplModelId: string } & UpdateModelDto) {
    const existing = await this.prisma.motorModel.findUnique({
      where: { iplModelId: dto.iplModelId },
    });
    if (!existing)
      throw new NotFoundException(`Model with ID ${dto.iplModelId} not found`);
    return this.prisma.motorModel.update({
      where: { iplModelId: dto.iplModelId },
      data: { ...dto },
    });
  }

  async listModels() {
    const models = await this.prisma.motorModel.findMany();
    if (!models.length) throw new NotFoundException("No models found");
    return { items: models };
  }

  async deleteModel(iplModelId: string) {
    const existing = await this.prisma.motorModel.findUnique({
      where: { iplModelId },
    });
    if (!existing)
      throw new NotFoundException(`Model with ID ${iplModelId} not found`);
    await this.prisma.motorModel.delete({ where: { iplModelId } });
    return {};
  }

  async createVariant(dto: CreateVariantDto) {
    const motorModel = await this.prisma.motorModel.findUnique({
      where: { iplModelId: dto.iplModelId },
      select: { id: true, iplMakeId: true },
    });

    if (!motorModel) throw new Error("Model not found");

    return this.prisma.motorVariant.create({
      data: {
        iplVariantId: dto.iplVariantId,
        name: dto.name,
        launchYear: dto.launchYear,
        iplVehicleCategoryId: dto.iplVehicleCategoryId,
        iplModelId: dto.iplModelId,
        motorModelId: motorModel.id,
        normalizedMmv: dto.normalizedMmv ?? "",
        fuelTypeId: dto.fuelTypeId,
        bodyTypeId: dto.bodyTypeId,
        bodyStyleId: dto.bodyStyleId,
        engineCapacity: dto.engineCapacity,
        seatCapacity: dto.seatCapacity,
        carryingCapacity: dto.carryingCapacity,
        iibCode: dto.iibCode,
        wheels: dto.wheels,
        active: dto.active ?? true,
      },
    });
  }

  async getVariant(iplVariantId: string) {
    const variant = await this.prisma.motorVariant.findUnique({
      where: { iplVariantId },
    });
    if (!variant)
      throw new NotFoundException(`Variant with ID ${iplVariantId} not found`);
    return variant;
  }

  async updateVariant(dto: { iplVariantId: string } & UpdateVariantDto) {
    const existing = await this.prisma.motorVariant.findUnique({
      where: { iplVariantId: dto.iplVariantId },
    });
    if (!existing)
      throw new NotFoundException(
        `Variant with ID ${dto.iplVariantId} not found`
      );
    return this.prisma.motorVariant.update({
      where: { iplVariantId: dto.iplVariantId },
      data: { ...dto },
    });
  }

  async listVariants() {
    const variants = await this.prisma.motorVariant.findMany();
    if (!variants.length) throw new NotFoundException("No variants found");
    return { items: variants };
  }

  async deleteVariant(iplVariantId: string) {
    const existing = await this.prisma.motorVariant.findUnique({
      where: { iplVariantId },
    });
    if (!existing)
      throw new NotFoundException(`Variant with ID ${iplVariantId} not found`);
    await this.prisma.motorVariant.delete({ where: { iplVariantId } });
    return {};
  }

  async parseVehicle(query: string, topK = 1) {
    function normalizeForSearch(s: string): string {
      return (s || "")
        .toLowerCase()
        .replace(/[^a-z0-9 ]/g, "")
        .replace(/\s+/g, " ")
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

    const rows: any[] = await this.prisma.$queryRawUnsafe(
      sql,
      normalized,
      topK
    );

    const mmvs = rows.map((r) => ({
      make: r.make,
      model: r.model,
      variant: r.variant,
      confidence: parseFloat(r.score) || 0,
    }));

    return { mmvs: mmvs };
  }
}
