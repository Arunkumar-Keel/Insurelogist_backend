import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateMakeDto, UpdateMakeDto } from './dtos/motor-make.dto';
import { CreateModelDto, UpdateModelDto } from './dtos/motor-model.dto';
import { CreateVariantDto, UpdateVariantDto } from './dtos/motor-variant.dto';
import { VehicleMake } from './interfaces/motor-make.interface';
import { VehicleModel } from './interfaces/motor-model.interface';
import { VehicleVariant } from './interfaces/motor-variant.interface';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBodyStyleDto, UpdateBodyStyleDto } from './dtos/motor-body-style.dto';
import { CreateBodyTypeDto } from './dtos/motor-body-type.dto';
import { CreateInsurerDto, UpdateInsurerDto } from './dtos/insurer-master.dto';
import { CreateKeyValueCategoryDto, UpdateKeyValueCategoryDto } from './dtos/motor-key-value-category';
import { CreateKeyValueStoreDto, UpdateKeyValueStoreDto, SearchKeyValueStoreDto } from './dtos/motor-key-value-store';
import { CreateGeneralCountryDto, UpdateGeneralCountryDto, SearchGeneralCountryDto } from './dtos/motor-general-country';
import { RpcException } from '@nestjs/microservices';
import { CreateGeneralStateDto, SearchGeneralStateDto, UpdateGeneralStateDto } from './dtos/motor-general-state';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { CreateGeneralDistrictDto, SearchGeneralDistrictDto, UpdateGeneralDistrictDto } from './dtos/motor-general-district';
import { status } from '@grpc/grpc-js';
import { CreateGeneralPincodeDto, UpdateGeneralPincodeDto, SearchGeneralPincodeDto } from './dtos/motor-general-pincode';
import { CreateGeneralCityDto, SearchGeneralCityDto, UpdateGeneralCityDto } from './dtos/motor-general-city';
import { CreateRTODto, SearchGeneralRTODto, UpdateRTODto } from './dtos/motor-rto';
import { CreateGeneralKeyValueCategoryDto, UpdateGeneralKeyValueCategoryDto } from './dtos/general-key-value-category';
import { UpdateGeneralKeyValueStoreDto, SearchGeneralKeyValueStoreDto } from './dtos/general-key-value-store';
import { CreateGeneralBankDto, UpdateGeneralBankDto } from './dtos/general-bank.dto';
import { CreateBranchWithAddressDto, UpdateBranchWithAddressDto } from './dtos/branch-address-map.dto';
import { SearchGeneralFinancerListDto } from 'apps/api-gateway/src/master-management/dtos/general-financer-list-master.dto';
import { CreateGeneralFinancerListDto, UpdateGeneralFinancerListDto } from './dtos/general-financer-list-master';
import { CreateAddonsDto, SearchAddonsDto, UpdateAddonsDto } from 'apps/api-gateway/src/master-management/dtos/addons.dto';

@Injectable()
export class MotorMasterService {
  constructor(
    private readonly prisma: PrismaService
  ) { }
  private makes = new Map<string, VehicleMake>();
  private models = new Map<string, VehicleModel>();
  private variants = new Map<string, VehicleVariant>();

  async createMake(dto: CreateMakeDto) {
    return this.prisma.motorMake.create({
      data: {
        iplMakeId: dto.iplMakeId,
        name: dto.name,
        logo: dto.logo,
        active: dto.active ?? true,
      },
    });
  }

  async getMake(iplMakeId: string) {
    const make = await this.prisma.motorMake.findUnique({
      where: { iplMakeId },
    });
    if (!make) throw new NotFoundException(`Make with ID ${iplMakeId} not found`);
    return make;
  }

  async updateMake(dto: { iplMakeId: string } & UpdateMakeDto) {
    const existingMake = await this.prisma.motorMake.findUnique({
      where: { iplMakeId: dto.iplMakeId },
    });
    if (!existingMake) throw new NotFoundException(`Make with ID ${dto.iplMakeId} not found`);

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

    if (makes.length === 0) throw new NotFoundException('No makes found');

    return { items: makes };
  }

  async deleteMake(iplMakeId: string) {

    const existingMake = await this.prisma.motorMake.findUnique({
      where: { iplMakeId },
    });

    if (!existingMake) throw new NotFoundException(`Make with ID ${iplMakeId} not found`);

    await this.prisma.motorMake.delete({
      where: { iplMakeId },
    });

    return { message: `Make with ID ${iplMakeId} deleted successfully` };
  }

  async createModel(dto: CreateModelDto) {
    const motorMake = await this.prisma.motorMake.findUnique({
      where: { iplMakeId: dto.iplMakeId },
      select: { id: true, iplMakeId: true }
    });

    if (!motorMake) throw new Error('Make not found');

    return this.prisma.motorModel.create({
      data: {
        iplModelId: dto.iplModelId,
        name: dto.name,
        iplVehicleCategoryId: dto.iplVehicleCategoryId,
        iplMakeId: dto.iplMakeId,
        make: { connect: { id: motorMake.id } }
      },
    });
  }


  async getModel(iplModelId: string) {
    const model = await this.prisma.motorModel.findUnique({ where: { iplModelId } });
    if (!model) throw new NotFoundException(`Model with ID ${iplModelId} not found`);
    return model;
  }

  async updateModel(dto: { iplModelId: string } & UpdateModelDto) {
    const existing = await this.prisma.motorModel.findUnique({ where: { iplModelId: dto.iplModelId } });
    if (!existing) throw new NotFoundException(`Model with ID ${dto.iplModelId} not found`);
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
    const existing = await this.prisma.motorModel.findUnique({ where: { iplModelId } });
    if (!existing) throw new NotFoundException(`Model with ID ${iplModelId} not found`);
    await this.prisma.motorModel.delete({ where: { iplModelId } });
    return {};
  }

 async createVariant(dto: CreateVariantDto) {
  const motorModel = await this.prisma.motorModel.findUnique({
    where: { iplModelId: dto.iplModelId },
    select: { id: true, iplMakeId: true },
  });

  if (!motorModel) throw new Error('Model not found');

  return this.prisma.motorVariant.create({
    data: {
      iplVariantId: dto.iplVariantId,
      name: dto.name,
      launchYear: dto.launchYear,
      iplVehicleCategoryId: dto.iplVehicleCategoryId,
      iplModelId: dto.iplModelId,
      motorModelId: motorModel.id, 
      normalizedMmv: dto.normalizedMmv ?? '',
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
    const variant = await this.prisma.motorVariant.findUnique({ where: { iplVariantId } });
    if (!variant) throw new NotFoundException(`Variant with ID ${iplVariantId} not found`);
    return variant;
  }

  async updateVariant(dto: { iplVariantId: string } & UpdateVariantDto) {
    const existing = await this.prisma.motorVariant.findUnique({ where: { iplVariantId: dto.iplVariantId } });
    if (!existing) throw new NotFoundException(`Variant with ID ${dto.iplVariantId} not found`);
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
    const existing = await this.prisma.motorVariant.findUnique({ where: { iplVariantId } });
    if (!existing) throw new NotFoundException(`Variant with ID ${iplVariantId} not found`);
    await this.prisma.motorVariant.delete({ where: { iplVariantId } });
    return {};
  }


  // ---------------- BODY STYLE ----------------
  async createBodyStyle(dto: CreateBodyStyleDto) {
    console.log('datadatadata', dto);

    const bodyType = await this.prisma.motorBodyType.findUnique({
      where: { iplBodyTypeId: dto.iplBodyTypeId },
    });

    if (!bodyType) {
      throw new Error(`MotorBodyType not found for iplBodyTypeId=${dto.iplBodyTypeId}`);
    }

    // Create the body style using resolved motorBodyTypeId
    return this.prisma.motorBodyStyle.create({
      data: {
        iplBodyStyleId: dto.iplBodyStyleId,
        name: dto.name,
        iplBodyTypeId: dto.iplBodyTypeId,
        motorBodyTypeId: bodyType.id,
        active: dto.active ?? true,
        deleted: dto.deleted ?? false,
        createdBy: dto.createdBy,
      },
    });
  }

  async getBodyStyle(iplBodyStyleId: string) {
    const bodyStyle = await this.prisma.motorBodyStyle.findUnique({
      where: { iplBodyStyleId },
      include: {
        bodyType: {
          select: { id: true, name: true },
        },
      }
    });
    if (!bodyStyle) throw new NotFoundException(`BodyStyle with ID ${iplBodyStyleId} not found`);
    return bodyStyle;
  }

  async updateBodyStyle(dto: { iplBodyStyleId: string } & UpdateBodyStyleDto) {
    console.log('dtoooo', dto)
    const existing = await this.prisma.motorBodyStyle.findUnique({ where: { iplBodyStyleId: dto.iplBodyStyleId } });
    if (!existing) throw new NotFoundException(`BodyStyle with ID ${dto.iplBodyStyleId} not found`);
    return this.prisma.motorBodyStyle.update({
      where: { iplBodyStyleId: dto.iplBodyStyleId },
      data: { ...dto },

    });
  }

  async listBodyStyle(page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [items, totalItems] = await Promise.all([
      this.prisma.motorBodyStyle.findMany({
        skip,
        take: limit,
        where: { deleted: false },
        include: {
          bodyType: {
            select: { id: true, name: true },
          },
        },
      }),
      this.prisma.motorBodyStyle.count({ where: { deleted: false } }),
    ]);

    return { items, totalItems };
  }


  async deleteBodyStyle(iplBodyStyleId: string) {
    const existing = await this.prisma.motorBodyStyle.findUnique({ where: { iplBodyStyleId } });
    if (!existing) throw new NotFoundException(`BodyStyle with ID ${iplBodyStyleId} not found`);
    await this.prisma.motorBodyStyle.delete({ where: { iplBodyStyleId } });
    return {};
  }

  // ---------------- BODY TYPE ----------------
  async createBodyType(dto: CreateBodyTypeDto) {

    // Create the body style using resolved motorBodyTypeId
    return this.prisma.motorBodyType.create({
      data: {
        iplBodyTypeId: dto.iplBodyTypeId,
        name: dto.name,
        active: dto.active ?? true,
        deleted: dto.deleted ?? false,
        createdBy: dto.createdBy,
      },
    });
  }

  async getBodyType(iplBodyTypeId: string) {
    const bodyStyle = await this.prisma.motorBodyType.findUnique({ where: { iplBodyTypeId } });
    if (!bodyStyle) throw new NotFoundException(`BodyStyle with ID ${iplBodyTypeId} not found`);
    return bodyStyle;
  }

  async updateBodyType(dto: { iplBodyTypeId: string } & UpdateBodyStyleDto) {
    const existing = await this.prisma.motorBodyType.findUnique({ where: { iplBodyTypeId: dto.iplBodyTypeId } });
    if (!existing) throw new NotFoundException(`BodyStyle with ID ${dto.iplBodyTypeId} not found`);
    return this.prisma.motorBodyType.update({
      where: { iplBodyTypeId: dto.iplBodyTypeId },
      data: { ...dto },
    });
  }

  async listBodyType(page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [items, totalItems] = await Promise.all([
      this.prisma.motorBodyType.findMany({
        skip,
        take: limit,
        where: { deleted: false },
      }),
      this.prisma.motorBodyType.count({ where: { deleted: false } }),
    ]);

    return { items, totalItems };
  }


  async deleteBodyType(iplBodyTypeId: string) {
    const existing = await this.prisma.motorBodyType.findUnique({ where: { iplBodyTypeId } });
    if (!existing) throw new NotFoundException(`BodyType with ID ${iplBodyTypeId} not found`);
    await this.prisma.motorBodyType.delete({ where: { iplBodyTypeId } });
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

    const mmvs = rows.map(r => ({
      make: r.make,
      model: r.model,
      variant: r.variant,
      confidence: parseFloat(r.score) || 0,
    }));

    return { mmvs: mmvs };
  }



  // ---------------- insurer master ----------------
  async createInsurerMaster(dto: CreateInsurerDto) {

    return this.prisma.generalInsurer.create({
      data: {
        iplInsurerId: dto.iplInsurerId,
        companyName: dto.companyName,
        companyCode: dto.companyCode,
        companyType: dto.companyType,
        iplIntegrated: dto.iplIntegrated,
        websiteUrl: dto.websiteUrl,
        sortOrder: dto.sortOrder,
        active: dto.active,
        deleted: dto.deleted ?? false,
        createdBy: dto.createdBy,
      },
    });
  }

  async getInsurerMaster(iplInsurerId: string) {
    const bodyStyle = await this.prisma.generalInsurer.findUnique({ where: { iplInsurerId } });
    if (!bodyStyle) throw new NotFoundException(`BodyStyle with ID ${iplInsurerId} not found`);
    return bodyStyle;
  }

  async updateInsurerMaster(dto: { iplInsurerId: string } & UpdateInsurerDto) {
    const existing = await this.prisma.generalInsurer.findUnique({ where: { iplInsurerId: dto.iplInsurerId } });
    if (!existing) throw new NotFoundException(`insurer master with ID ${dto.iplInsurerId} not found`);
    return this.prisma.generalInsurer.update({
      where: { iplInsurerId: dto.iplInsurerId },
      data: { ...dto },
    });
  }

  async listInsurerMaster(page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [items, totalItems] = await Promise.all([
      this.prisma.generalInsurer.findMany({
        skip,
        take: limit,
        where: { deleted: false },
      }),
      this.prisma.generalInsurer.count({ where: { deleted: false } }),
    ]);

    return { items, totalItems };
  }


  async deleteInsurerMaster(iplInsurerId: string) {
    const existing = await this.prisma.generalInsurer.findUnique({ where: { iplInsurerId } });
    if (!existing) throw new NotFoundException(`insurer master with ID ${iplInsurerId} not found`);
    await this.prisma.generalInsurer.delete({ where: { iplInsurerId } });
    return {};
  }

  async createCategory(dto: CreateKeyValueCategoryDto) {
    try {
      // Generate the auto-increment ID dynamically
      const iplIdFormat = await generateIplId({
        prefixSource: dto.categoryName,
        model: this.prisma.motorKeyValueCategory,
        fieldName: 'iplIdFormat',
      });

      return await this.prisma.motorKeyValueCategory.create({
        data: {
          categoryName: dto.categoryName,
          iplIdFormat,
          description: dto.description,
          active: dto.active ?? true,
        },
      });
    } catch (err: any) {
      if (err.code === 'P2002') {
        // Unique constraint error
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Category with this ${err.meta?.target?.join(', ')} already exists`,
        });
      }

      // fallback for unknown errors
      throw new RpcException({
        code: status.INTERNAL,
        message: err.message || 'Internal server error',
      });
    }
  }



  async listCategoryKeyValue() {
    const category = await this.prisma.motorKeyValueCategory.findMany();

    if (category.length === 0) throw new NotFoundException('No category key value found');

    return { items: category };
  }

  async getCategoryKeyValue(id: string) {
    const category = await this.prisma.motorKeyValueCategory.findUnique({
      where: { id },
    });
    if (!category) throw new NotFoundException(`Category Key Value with ID ${id} not found`);
    return category;
  }
  async listCategoryValue(
    page: number,
    limit: number,
    filters: Record<string, any>
  ) {
    const skip = (page - 1) * limit;

    const where: any = { deleted: false, ...filters };

    if (filters.categoryName) {
      where.categoryName = { contains: filters.categoryName, mode: 'insensitive' };
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.motorKeyValueCategory.findMany({
        skip,
        take: limit,
        where,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.motorKeyValueCategory.count({ where }),
    ]);

    return { items, total, page, limit };
  }
  async updateCategoryKeyValue(id: string, dto: UpdateKeyValueCategoryDto) {
    const existing = await this.prisma.motorKeyValueCategory.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Category with ID ${id} not found`,
      });
    }

    try {
      // Check for duplicate categoryName if it's changing
      if (dto.categoryName && dto.categoryName !== existing.categoryName) {
        const duplicate = await this.prisma.motorKeyValueCategory.findUnique({
          where: { categoryName: dto.categoryName },
        });
        if (duplicate) {
          throw new RpcException({
            code: status.ALREADY_EXISTS,
            message: `Category name "${dto.categoryName}" already exists`,
          });
        }
      }

      return await this.prisma.motorKeyValueCategory.update({
        where: { id },
        data: {
          categoryName: dto.categoryName ?? existing.categoryName,
          iplIdFormat: dto.iplIdFormat ?? existing.iplIdFormat,
          description: dto.description ?? existing.description,
          active: dto.active ?? existing.active,
        },
      });
    } catch (err: any) {
      // fallback for unexpected errors
      throw new RpcException({
        code: status.INTERNAL,
        message: err.message || 'Internal server error',
      });
    }
  }



  async deleteCategorykeyValue(id: string) {

    const existingCategoryKeyValue = await this.prisma.motorKeyValueCategory.findUnique({
      where: { id },
    });

    if (!existingCategoryKeyValue) throw new NotFoundException(`Category Key Value with ID ${id} not found`);

    await this.prisma.motorKeyValueCategory.delete({
      where: { id },
    });

    return { message: `Category Key Value with ID ${id} deleted successfully` };
  }



  async createKeyValueStore(dto: CreateKeyValueStoreDto) {
    try {
      // Optional: Validate category exists first
      const category = await this.prisma.motorKeyValueCategory.findUnique({
        where: { id: dto.categoryId },
      });
      if (!category) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `Category with ID ${dto.categoryId} not found`,
        });
      }

      const iplId = await generateIplId({
        prefixSource: dto.keyName,
        model: this.prisma.motorKeyValueStore,
        fieldName: 'iplId',
      });

      return await this.prisma.motorKeyValueStore.create({
        data: {
          categoryId: dto.categoryId,
          keyName: dto.keyName,
          iplId,
          parentKeyId: dto.parentKeyId ?? null,
          sortOrder: dto.sortOrder ?? 0,
          active: dto.active ?? true,
        },
      });
    } catch (err: any) {
      // Prisma foreign key constraint
      if (err.code === 'P2003') {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `Category with ID ${dto.categoryId} does not exist`,
        });
      }

      // Other unknown errors
      throw new RpcException({
        code: status.INTERNAL,
        message: err.message || 'Internal server error',
      });
    }
  }


 async listKeyValueStore() {
  const items = await this.prisma.motorKeyValueStore.findMany({
    include: {
      category: true, // Include associated category details
    },
  });

  if (items.length === 0) throw new NotFoundException('No category key value found');

  // Optional: format the response to include category details neatly
  const formattedItems = items.map(item => ({
    id: item.id,
    keyName: item.keyName,
    iplId: item.iplId,
    sortOrder: item.sortOrder,
    active: item.active,
    parentKeyId: item.parentKeyId ?? null,
    category: {
      id: item.category.id,
      name: item.category.categoryName,
      iplIdFormat: item.category.iplIdFormat,
      description: item.category.description,
    },
  }));

  return { items: formattedItems };
}


 async getKeyValueStore(id: string) {
  const keyValue = await this.prisma.motorKeyValueStore.findUnique({
    where: { id },
    include: {
      category: true, // This will fetch the entire category row
    },
  });

  if (!keyValue) {
    throw new NotFoundException(`Key Value with ID ${id} not found`);
  }

  // Return keyValue along with category details in a cleaner format
  return {
    id: keyValue.id,
    keyName: keyValue.keyName,
    iplId: keyValue.iplId,
    sortOrder: keyValue.sortOrder,
    active: keyValue.active,
    category: {
      id: keyValue.category.id,
      name: keyValue.category.categoryName,
      iplIdFormat: keyValue.category.iplIdFormat,
      description: keyValue.category.description,
    },
  };
}


  async listKeyValueStoreAll(
  page: number,
  limit: number,
  filters: Record<string, any>
) {
  const skip = (page - 1) * limit;

  const where: any = { deleted: false, ...filters };

  if (filters.keyName) {
    where.keyName = { contains: filters.keyName, mode: 'insensitive' };
  }
  if (filters.categoryId) {
    where.categoryId = filters.categoryId.trim();
  }

  const [items, total] = await this.prisma.$transaction([
    this.prisma.motorKeyValueStore.findMany({
      skip,
      take: limit,
      where,
      orderBy: { createdAt: 'desc' },
      include: { category: true }, // Include category details
    }),
    this.prisma.motorKeyValueStore.count({ where }),
  ]);

  // Format items to include category info neatly
  const formattedItems = items.map(item => ({
    id: item.id,
    keyName: item.keyName,
    iplId: item.iplId,
    sortOrder: item.sortOrder,
    active: item.active,
    parentKeyId: item.parentKeyId ?? null,
    category: item.category
      ? {
          id: item.category.id,
          name: item.category.categoryName,
          iplIdFormat: item.category.iplIdFormat,
          description: item.category.description,
        }
      : null,
  }));

  return { items: formattedItems, total, page, limit };
}



  async updateKeyValueStore(id: string, dto: UpdateKeyValueStoreDto) {
    try {
      const existing = await this.prisma.motorKeyValueStore.findUnique({
        where: { id },
      });

      if (!existing) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `KeyValue Store with ID ${id} not found`,
        });
      }

      // Check for duplicates if keyName or categoryId is being updated
      if ((dto.keyName && dto.keyName !== existing.keyName) ||
        (dto.categoryId && dto.categoryId !== existing.categoryId)) {
        const duplicate = await this.prisma.motorKeyValueStore.findFirst({
          where: {
            keyName: dto.keyName ?? existing.keyName,
            categoryId: dto.categoryId ?? existing.categoryId,
          },
        });
        if (duplicate) {
          throw new RpcException({
            code: status.ALREADY_EXISTS,
            message: `Key name "${dto.keyName}" already exists in this category`,
          });
        }
      }

      return await this.prisma.motorKeyValueStore.update({
        where: { id },
        data: {
          categoryId: dto.categoryId ?? existing.categoryId,
          keyName: dto.keyName ?? existing.keyName,
          parentKeyId: dto.parentKeyId ?? existing.parentKeyId,
          sortOrder: dto.sortOrder ?? existing.sortOrder,
          active: dto.active ?? existing.active,
        },
      });
    } catch (err: any) {
      if (err instanceof RpcException) throw err;

      throw new RpcException({
        code: status.INTERNAL,
        message: err.message || 'Internal server error',
      });
    }
  }


  async deletekeyValueStore(id: string) {

    const existingCategoryKeyValue = await this.prisma.motorKeyValueStore.findUnique({
      where: { id },
    });

    if (!existingCategoryKeyValue) throw new NotFoundException(`Category Key Value with ID ${id} not found`);

    await this.prisma.motorKeyValueStore.delete({
      where: { id },
    });

    return { message: `Category Key Value with ID ${id} deleted successfully` };
  }

  async keyValueStoreSearch(dto: SearchKeyValueStoreDto) {
    const { page = 1, limit = 10, search } = dto;
    const skip = (page - 1) * limit;
    const where: any = { deleted: false };

    if (search && search.trim() !== '') {
      const term = search.trim();
      where.OR = [
        { keyName: { contains: term, mode: 'insensitive' } },
        { iplId: { contains: term, mode: 'insensitive' } },
        { categoryId: { contains: term, mode: 'insensitive' } },

      ];
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.motorKeyValueStore.findMany({
        skip,
        take: limit,
        where,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.motorKeyValueStore.count({ where }),
    ]);

    return { items, total, page, limit };
  }


  async createGeneralCountry(dto: CreateGeneralCountryDto) {
    try {
      // Find the last created country to generate the next ID
      const lastCountry = await this.prisma.generalCountry.findFirst({
        orderBy: { createdAt: 'desc' },
      });

      let newIdNumber = 1;
      if (lastCountry?.iplCountryId) {
        const match = lastCountry.iplCountryId.match(/(\d+)$/);
        if (match) {
          newIdNumber = parseInt(match[1], 10) + 1;
        }
      }

      const iplCountryId = `${dto.code}${newIdNumber.toString().padStart(4, '0')}`;

      return await this.prisma.generalCountry.create({
        data: {
          iplCountryId,
          name: dto.name,
          code: dto.code,
          displayName: dto.displayName,
          active: dto.active ?? true,
        },
      });
    } catch (err: any) {
      if (err.code === 'P2002') {
        // Unique constraint error
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Country with this ${err.meta?.target?.join(', ')} already exists`,
        });
      }

      throw new RpcException({
        code: status.INTERNAL,
        message: err.message || 'Internal server error',
      });
    }
  }

  async listCountryAll() {
    const country = await this.prisma.generalCountry.findMany();

    if (country.length === 0) throw new NotFoundException('No  country value found');

    return { items: country };
  }
  async getCountry(id: string) {
    const country = await this.prisma.generalCountry.findUnique({
      where: { id },
    });
    console.log(country, id, "knnnk")
    if (!country) throw new NotFoundException(`Country Value with ID ${id} not found`);
    return country;
  }
  async listCountry(
    page: number,
    limit: number,
    filters: {
      name?: string;
      code?: string;
      displayName?: string;
      active?: boolean;
      createdBy?: string;
      updatedBy?: string;
      deleted?: boolean;
    }
  ): Promise<{ items: any[]; total: number }> {
    const where: any = {};

    if (filters.name) {
      where.name = { contains: filters.name, mode: 'insensitive' };
    }
    if (filters.code) {
      where.code = { contains: filters.code, mode: 'insensitive' };
    }
    if (filters.displayName) {
      where.displayName = { contains: filters.displayName, mode: 'insensitive' };
    }
    if (filters.active !== undefined) {
      where.active = filters.active;
    }
    if (filters.createdBy) {
      where.createdBy = filters.createdBy;
    }
    if (filters.updatedBy) {
      where.updatedBy = filters.updatedBy;
    }
    if (filters.deleted !== undefined) {
      where.deleted = filters.deleted;
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.generalCountry.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.generalCountry.count({ where }),
    ]);

    return { items, total };
  }
  async updateCountry(id: string, dto: UpdateGeneralCountryDto) {
    try {
      const existing = await this.prisma.generalCountry.findUnique({
        where: { id },
      });

      if (!existing) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `Country with ID ${id} not found`,
        });
      }

      // Check for duplicate code
      if (dto.code && dto.code !== existing.code) {
        const duplicate = await this.prisma.generalCountry.findFirst({
          where: {
            code: dto.code,
            deleted: false,
            NOT: { id },
          },
        });
        if (duplicate) {
          throw new RpcException({
            code: status.ALREADY_EXISTS,
            message: `Country with code "${dto.code}" already exists`,
          });
        }
      }

      // Check for duplicate name
      if (dto.name && dto.name !== existing.name) {
        const duplicate = await this.prisma.generalCountry.findFirst({
          where: {
            name: dto.name,
            deleted: false,
            NOT: { id },
          },
        });
        if (duplicate) {
          throw new RpcException({
            code: status.ALREADY_EXISTS,
            message: `Country with name "${dto.name}" already exists`,
          });
        }
      }

      return await this.prisma.generalCountry.update({
        where: { id },
        data: {
          name: dto.name ?? existing.name,
          code: dto.code ?? existing.code,
          displayName: dto.displayName ?? existing.displayName,
          active: dto.active ?? existing.active,
        },
      });
    } catch (err: any) {
      // fallback for unknown errors
      if (err instanceof RpcException) throw err;

      throw new RpcException({
        code: status.INTERNAL,
        message: err.message || 'Internal server error',
      });
    }
  }


  async deleteCountry(id: string) {

    const existing = await this.prisma.generalCountry.findUnique({
      where: { id },
    });

    if (!existing) throw new NotFoundException(`Country Value with ID ${id} not found`);

    await this.prisma.generalCountry.delete({
      where: { id },
    });

    return { message: `Country Key Value with ID ${id} deleted successfully` };
  }


  async countrySearch(dto: SearchGeneralCountryDto) {
    const { page = 1, limit = 10, search } = dto;
    const skip = (page - 1) * limit;

    const where: any = { deleted: false };

    if (search && search.trim() !== '') {
      const term = search.trim();

      where.OR = [
        { name: { contains: term, mode: 'insensitive' } },
        { code: { contains: term, mode: 'insensitive' } },
        { displayName: { contains: term, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.generalCountry.findMany({
        skip,
        take: limit,
        where,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.generalCountry.count({ where }),
    ]);

    return { items, total, page, limit };
  }

 async createGeneralState(dto: CreateGeneralStateDto) {
  try {
    // Generate IPL State ID, not Country ID
    const iplStateId = await generateIplId({
      prefixSource: dto.code || dto.name,
      model: this.prisma.generalState,
      fieldName: 'iplStateId',
    });

    return await this.prisma.generalState.create({
      data: {
        countryId: dto.countryId,
        name: dto.name,
        code: dto.code,
        displayName: dto.displayName,
        active: dto.active ?? true,
        createdBy: dto.createdBy,
        iplStateId,              // Correct field
        iplCountryId: dto.countryId, // Link to the country's IPL ID if needed
      },
    });
  } catch (err: any) {
    if (err.code === 'P2002') {
      const target = Array.isArray(err.meta?.target)
        ? err.meta?.target.join(', ')
        : 'field';

      throw new RpcException({
        code: status.INTERNAL,
        message: err.message || 'Internal server error',
      });
    }

    if (err.code === 'P2003') {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Referenced country with ID ${dto.countryId} does not exist`,
      });
    }

    throw new RpcException({
      code: status.INTERNAL,
      message: err.message || 'Internal server error',
    });
  }

 }
 async listStateAll() {
  const states = await this.prisma.generalState.findMany({
    include: { country: true }, // Include associated country
  });

  if (states.length === 0)
    throw new NotFoundException('No state value found');

  const formatted = states.map(state => ({
    id: state.id,
    name: state.name,
    code: state.code,
    displayName: state.displayName,
    active: state.active,
    country: state.country
      ? {
          id: state.country.id,
          name: state.country.name,
          code: state.country.code,
          displayName: state.country.displayName,
          active: state.country.active,
        }
      : null,
  }));

  return { items: formatted };
}

 async getState(id: string) {
  const state = await this.prisma.generalState.findUnique({
    where: { id },
    include: { country: true }, // Include associated country
  });

  if (!state)
    throw new NotFoundException(`State Value with ID ${id} not found`);

  return {
    id: state.id,
    name: state.name,
    code: state.code,
    displayName: state.displayName,
    active: state.active,
    country: state.country
      ? {
          id: state.country.id,
          name: state.country.name,
          code: state.country.code,
          displayName: state.country.displayName,
          active: state.country.active,
        }
      : null,
  };
}

  async listState(
    page: number,
    limit: number,
    filters: {
      name?: string;
      code?: string;
      displayName?: string;
      active?: boolean;
      createdBy?: string;
      updatedBy?: string;
      deleted?: boolean;
    }
  ): Promise<{ items: any[]; total: number }> {
    const where: any = {};

    if (filters.name) {
      where.name = { contains: filters.name, mode: 'insensitive' };
    }
    if (filters.code) {
      where.code = { contains: filters.code, mode: 'insensitive' };
    }
    if (filters.displayName) {
      where.displayName = { contains: filters.displayName, mode: 'insensitive' };
    }
    if (filters.active !== undefined) {
      where.active = filters.active;
    }
    if (filters.createdBy) {
      where.createdBy = filters.createdBy;
    }
    if (filters.updatedBy) {
      where.updatedBy = filters.updatedBy;
    }
    if (filters.deleted !== undefined) {
      where.deleted = filters.deleted;
    }

   const [items, total] = await this.prisma.$transaction([
  this.prisma.generalState.findMany({
    where,
    skip: (page - 1) * limit,
    take: limit,
    orderBy: { createdAt: 'desc' },
    include: { country: true }, // Include associated country
  }),
  this.prisma.generalState.count({ where }),
]);

const formattedItems = items.map(state => ({
  id: state.id,
  name: state.name,
  code: state.code,
  displayName: state.displayName,
  active: state.active,
  country: state.country
    ? {
        id: state.country.id,
        name: state.country.name,
        code: state.country.code,
        displayName: state.country.displayName,
        active: state.country.active,
      }
    : null,
}));

return { items: formattedItems, total };
  }
  async updateState(id: string, dto: UpdateGeneralStateDto) {
    const existing = await this.prisma.generalState.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `State with ID ${id} not found`,
      });
    }

    // Check for duplicate code
    if (dto.code && dto.code !== existing.code) {
      const duplicate = await this.prisma.generalState.findFirst({
        where: {
          code: dto.code,
          deleted: false,
          NOT: { id },
        },
      });
      if (duplicate) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `State with code "${dto.code}" already exists`,
        });
      }
    }

    // Check for duplicate name
    if (dto.name && dto.name !== existing.name) {
      const duplicate = await this.prisma.generalState.findFirst({
        where: {
          name: dto.name,
          deleted: false,
          NOT: { id },
        },
      });
      if (duplicate) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `State with name "${dto.name}" already exists`,
        });
      }
    }

    return this.prisma.generalState.update({
      where: { id },
      data: {
        name: dto.name ?? existing.name,
        code: dto.code ?? existing.code,
        displayName: dto.displayName ?? existing.displayName,
        active: dto.active ?? existing.active,
      },
    });
  }


  async deleteState(id: string) {

    const existing = await this.prisma.generalState.findUnique({
      where: { id },
    });

    if (!existing) throw new NotFoundException(`State Value with ID ${id} not found`);

    await this.prisma.generalState.delete({
      where: { id },
    });

    return { message: `State Key Value with ID ${id} deleted successfully` };
  }

 async stateSearch(dto: SearchGeneralStateDto) {
  const { page = 1, limit = 10, search } = dto;
  const skip = (page - 1) * limit;
  const where: any = { deleted: false };

  if (search && search.trim() !== '') {
    const term = search.trim();
    where.OR = [
      { name: { contains: term, mode: 'insensitive' } },
      { code: { contains: term, mode: 'insensitive' } }, // optional: allow code search
      { displayName: { contains: term, mode: 'insensitive' } }, // optional: allow displayName search
    ];
  }

  const [states, total] = await this.prisma.$transaction([
    this.prisma.generalState.findMany({
      skip,
      take: limit,
      where,
      orderBy: { createdAt: 'desc' },
      include: { country: true }, // ✅ include country details
    }),
    this.prisma.generalState.count({ where }),
  ]);

  // ✅ format response
  const items = states.map(state => ({
    id: state.id,
    iplStateId: state.iplStateId,
    iplCountryId: state.iplCountryId,
    countryId: state.countryId,
    name: state.name,
    code: state.code,
    displayName: state.displayName,
    active: state.active,
    createdBy: state.createdBy,
    updatedBy: state.updatedBy,
    deleted: state.deleted,
    country: state.country
      ? {
          id: state.country.id,
          name: state.country.name,
          code: state.country.code,
          displayName: state.country.displayName,
          active: state.country.active,
        }
      : null,
  }));

  return { items, total, page, limit };
}


  async createGeneralDistrict(dto: CreateGeneralDistrictDto) {
    try {
      const iplDistrictId = await generateIplId({
        prefixSource: dto.name,
        model: this.prisma.generalDistrict,
        fieldName: 'iplDistrictId',
      });

      // Create the record
      return await this.prisma.generalDistrict.create({
        data: {
          stateId: dto.stateId,
          name: dto.name,
          iplStateId: dto.iplStateId,
          displayName: dto.displayName,
          active: dto.active ?? true,
          createdBy: dto.createdBy,
          iplDistrictId,
        },
      });
    } catch (error: any) {
      if (error.code === 'P2002') {
        // Unique constraint violation
        const target = Array.isArray(error.meta?.target)
          ? (error.meta?.target as string[]).join(', ')
          : 'field';

        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `GeneralDistrict with this ${target} already exists`,
        });
      }

      if (error.code === 'P2003') {
        // Foreign key violation
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `Referenced state with ID ${dto.stateId} does not exist`,
        });
      }

      // Fallback for other errors
      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || 'Internal server error',
      });
    }
  }


 async listDistrictAll() {
  const districts = await this.prisma.generalDistrict.findMany({
    include: { state: true }, // ✅ pull in state details
  });

  if (districts.length === 0) throw new NotFoundException('No District value found');

  return {
    items: districts.map(d => ({
      id: d.id,
      iplDistrictId: d.iplDistrictId,
      iplStateId: d.iplStateId,
      stateId: d.stateId,
      name: d.name,
      displayName: d.displayName,
      active: d.active,
      createdBy: d.createdBy,
      updatedBy: d.updatedBy,
      deleted: d.deleted,
      state: d.state
        ? {
            id: d.state.id,
            iplStateId: d.state.iplStateId,
            name: d.state.name,
            code: d.state.code,
            displayName: d.state.displayName,
          }
        : null,
    })),
  };
}

 async getDistrict(id: string) {
  const district = await this.prisma.generalDistrict.findUnique({
    where: { id },
    include: { state: true },
  });

  if (!district) throw new NotFoundException(`District with ID ${id} not found`);

  return {
    id: district.id,
    iplDistrictId: district.iplDistrictId,
    iplStateId: district.iplStateId,
    stateId: district.stateId,
    name: district.name,
    displayName: district.displayName,
    active: district.active,
    createdBy: district.createdBy,
    updatedBy: district.updatedBy,
    deleted: district.deleted,
    state: district.state
      ? {
          id: district.state.id,
          iplStateId: district.state.iplStateId,
          name: district.state.name,
          code: district.state.code,
          displayName: district.state.displayName,
        }
      : null,
  };
}

  async listDistrict(
  page: number,
  limit: number,
  filters: {
    name?: string;
    displayName?: string;
    active?: boolean;
    createdBy?: string;
    updatedBy?: string;
    deleted?: boolean;
  }
): Promise<{ items: any[]; total: number }> {
  const where: any = {};

  if (filters.name) {
    where.name = { contains: filters.name, mode: 'insensitive' };
  }
  if (filters.displayName) {
    where.displayName = { contains: filters.displayName, mode: 'insensitive' };
  }
  if (filters.active !== undefined) {
    where.active = filters.active;
  }
  if (filters.createdBy) {
    where.createdBy = filters.createdBy;
  }
  if (filters.updatedBy) {
    where.updatedBy = filters.updatedBy;
  }
  if (filters.deleted !== undefined) {
    where.deleted = filters.deleted;
  }

  const [districts, total] = await this.prisma.$transaction([
    this.prisma.generalDistrict.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: { state: true }, // ✅ include state details
    }),
    this.prisma.generalDistrict.count({ where }),
  ]);

  const items = districts.map(d => ({
    id: d.id,
    iplDistrictId: d.iplDistrictId,
    iplStateId: d.iplStateId,
    stateId: d.stateId,
    name: d.name,
    displayName: d.displayName,
    active: d.active,
    createdBy: d.createdBy,
    updatedBy: d.updatedBy,
    deleted: d.deleted,
    state: d.state
      ? {
          id: d.state.id,
          iplStateId: d.state.iplStateId,
          name: d.state.name,
          code: d.state.code,
          displayName: d.state.displayName,
        }
      : null,
  }));

  return { items, total };
}

  async updateDistrict(id: string, dto: UpdateGeneralDistrictDto) {
    const existing = await this.prisma.generalDistrict.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `District with ID ${id} not found`,
      });
    }

    if (dto.name && dto.name !== existing.name) {
      const duplicate = await this.prisma.generalDistrict.findFirst({
        where: {
          name: dto.name,
          deleted: false,
          NOT: { id },
        },
      });

      if (duplicate) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `District with name "${dto.name}" already exists`,
        });
      }
    }

    return this.prisma.generalDistrict.update({
      where: { id },
      data: {
        name: dto.name ?? existing.name,
        displayName: dto.displayName ?? existing.displayName,
        active: dto.active ?? existing.active,
      },
    });
  }


  async deleteDistrict(id: string) {

    const existing = await this.prisma.generalDistrict.findUnique({
      where: { id },
    });

    if (!existing) throw new NotFoundException(`District with ID ${id} not found`);

    await this.prisma.generalDistrict.delete({
      where: { id },
    });

    return { message: `District with ID ${id} deleted successfully` };
  }

 async districtSearch(dto: SearchGeneralDistrictDto) {
  const { page = 1, limit = 10, search } = dto;
  const skip = (page - 1) * limit;

  const where: any = { deleted: false };

  if (search && search.trim() !== '') {
    const term = search.trim();
    where.OR = [
      { name: { contains: term, mode: 'insensitive' } },
    ];
  }

  const [districts, total] = await this.prisma.$transaction([
    this.prisma.generalDistrict.findMany({
      skip,
      take: limit,
      where,
      orderBy: { createdAt: 'desc' },
      include: { state: true }, // ✅ include state details
    }),
    this.prisma.generalDistrict.count({ where }),
  ]);

  return {
    items: districts.map(d => ({
      id: d.id,
      iplDistrictId: d.iplDistrictId,
      iplStateId: d.iplStateId,
      stateId: d.stateId,
      name: d.name,
      displayName: d.displayName,
      active: d.active,
      createdBy: d.createdBy,
      updatedBy: d.updatedBy,
      deleted: d.deleted,
      state: d.state
        ? {
            id: d.state.id,
            iplStateId: d.state.iplStateId,
            name: d.state.name,
            code: d.state.code,
            displayName: d.state.displayName,
          }
        : null,
    })),
    total,
    page,
    limit,
  };
}


 async createGeneralPincode(dto: CreateGeneralPincodeDto) {
  try {
    return await this.prisma.generalPinCode.create({
      data: {
        cityId: dto.cityId,
        iplCityId: dto.iplCityId,
        districtId: dto.districtId,
        iplDistrictId: dto.iplDistrictId,
        stateId: dto.stateId,
        iplStateId: dto.iplStateId,
        countryId: dto.countryId,
        iplCountryId: dto.iplCountryId,
        code: dto.code,
        active: dto.active ?? true,
      },
    });
  } catch (error: any) {
    if (error.code === "P2002") {
      // Unique constraint violation
      const target = Array.isArray(error.meta?.target)
        ? (error.meta?.target as string[]).join(", ")
        : "field";

      throw new RpcException({
        code: status.ALREADY_EXISTS,
        message: `GeneralPincode with this ${target} already exists`,
      });
    }

    if (error.code === "P2003") {
      // Foreign key violation
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Referenced entity does not exist. Please check cityId, districtId, stateId, and countryId.`,
      });
    }

    // Fallback for other errors
    throw new RpcException({
      code: status.INTERNAL,
      message: error.message || "Internal server error",
    });
  }
}


  async listPincodeAll() {
  const pincodes = await this.prisma.generalPinCode.findMany({
    include: {
      city: true,
      district: true,
      state: true,
      country: true,
    },
  });

  if (pincodes.length === 0) throw new NotFoundException('No Pincode value found');

  return {
    items: pincodes.map(p => ({
      id: p.id,
      iplCityId: p.iplCityId,
      iplDistrictId: p.iplDistrictId,
      iplStateId: p.iplStateId,
      iplCountryId: p.iplCountryId,
      cityId: p.cityId,
      districtId: p.districtId,
      stateId: p.stateId,
      countryId: p.countryId,
      code: p.code,
      active: p.active,
      createdBy: p.createdBy,
      updatedBy: p.updatedBy,
      deleted: p.deleted,
      city: p.city
        ? { id: p.city.id, name: p.city.name, displayName: p.city.displayName }
        : null,
      district: p.district
        ? { id: p.district.id, name: p.district.name, displayName: p.district.displayName }
        : null,
      state: p.state
        ? { id: p.state.id, name: p.state.name, displayName: p.state.displayName }
        : null,
      country: p.country
        ? { id: p.country.id, name: p.country.name, displayName: p.country.displayName }
        : null,
    })),
  };
}

 async getPincode(id: string) {
  const pincode = await this.prisma.generalPinCode.findUnique({
    where: { id },
    include: { city: true, district: true, state: true, country: true }, 
  });

  if (!pincode) throw new NotFoundException(`Pincode with ID ${id} not found`);

  return {
    id: pincode.id,
    iplCityId: pincode.iplCityId,
    iplDistrictId: pincode.iplDistrictId,
    iplStateId: pincode.iplStateId,
    iplCountryId: pincode.iplCountryId,
    cityId: pincode.cityId,
    districtId: pincode.districtId,
    stateId: pincode.stateId,
    countryId: pincode.countryId,
    code: pincode.code,
    active: pincode.active,
    createdBy: pincode.createdBy,
    updatedBy: pincode.updatedBy,
    deleted: pincode.deleted,
    city: pincode.city
      ? { id: pincode.city.id, name: pincode.city.name, displayName: pincode.city.displayName }
      : null,
    district: pincode.district
      ? { id: pincode.district.id, name: pincode.district.name, displayName: pincode.district.displayName }
      : null,
    state: pincode.state
      ? { id: pincode.state.id, name: pincode.state.name, displayName: pincode.state.displayName }
      : null,
    country: pincode.country
      ? { id: pincode.country.id, name: pincode.country.name, displayName: pincode.country.displayName }
      : null,
  };
}

 async listPincode(
  page: number,
  limit: number,
  filters: {
    cityId?: string;
    districtId?: string;
    stateId?: string;
    countryId?: string;
    code?: string;
    active?: boolean;
    createdBy?: string;
    updatedBy?: string;
    deleted?: boolean;
  }
): Promise<{ items: any[]; total: number }> {
  const where: any = {};

  if (filters.cityId) where.cityId = filters.cityId;
  if (filters.districtId) where.districtId = filters.districtId;
  if (filters.stateId) where.stateId = filters.stateId;
  if (filters.countryId) where.countryId = filters.countryId;
  if (filters.code) where.code = { contains: filters.code, mode: 'insensitive' };
  if (filters.active !== undefined) where.active = filters.active;
  if (filters.createdBy) where.createdBy = filters.createdBy;
  if (filters.updatedBy) where.updatedBy = filters.updatedBy;
  if (filters.deleted !== undefined) where.deleted = filters.deleted;

  const [items, total] = await this.prisma.$transaction([
    this.prisma.generalPinCode.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: { city: true, district: true, state: true, country: true }, // ✅ associations
    }),
    this.prisma.generalPinCode.count({ where }),
  ]);

  return {
    items: items.map(p => ({
      id: p.id,
      iplCityId: p.iplCityId,
      iplDistrictId: p.iplDistrictId,
      iplStateId: p.iplStateId,
      iplCountryId: p.iplCountryId,
      cityId: p.cityId,
      districtId: p.districtId,
      stateId: p.stateId,
      countryId: p.countryId,
      code: p.code,
      active: p.active,
      createdBy: p.createdBy,
      updatedBy: p.updatedBy,
      deleted: p.deleted,
      city: p.city ? { id: p.city.id, name: p.city.name, displayName: p.city.displayName } : null,
      district: p.district
        ? { id: p.district.id, name: p.district.name, displayName: p.district.displayName }
        : null,
      state: p.state ? { id: p.state.id, name: p.state.name, displayName: p.state.displayName } : null,
      country: p.country
        ? { id: p.country.id, name: p.country.name, displayName: p.country.displayName }
        : null,
    })),
    total,
  };
}


  async updatePincode(id: string, dto: UpdateGeneralPincodeDto) {
    const existing = await this.prisma.generalPinCode.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Pincode with ID ${id} not found`,
      });
    }

    // Check for duplicate code
    if (dto.code && dto.code !== existing.code) {
      const duplicate = await this.prisma.generalPinCode.findFirst({
        where: {
          code: dto.code,
          deleted: false,
          NOT: { id },
        },
      });

      if (duplicate) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Pincode with code "${dto.code}" already exists`,
        });
      }
    }

    return this.prisma.generalPinCode.update({
      where: { id },
      data: {
        code: dto.code ?? existing.code,
        cityId: dto.cityId ?? existing.cityId,
        districtId: dto.districtId ?? existing.districtId,
        stateId: dto.stateId ?? existing.stateId,
        countryId: dto.countryId ?? existing.countryId,
        active: dto.active ?? existing.active,
      },
    });
  }



  async deletePincode(id: string) {

    const existing = await this.prisma.generalPinCode.findUnique({
      where: { id },
    });

    if (!existing) throw new NotFoundException(`Pincode with ID ${id} not found`);

    await this.prisma.generalPinCode.delete({
      where: { id },
    });

    return { message: `Pincode with ID ${id} deleted successfully` };
  }

 async pincodeSearch(dto: SearchGeneralPincodeDto) {
  const { page = 1, limit = 10, search } = dto;
  const skip = (page - 1) * limit;
  const where: any = { deleted: false };

  if (search && search.trim() !== '') {
    const term = search.trim();
    where.OR = [
      { code: { contains: term, mode: 'insensitive' } },
    ];
  }

  const [pincodes, total] = await this.prisma.$transaction([
    this.prisma.generalPinCode.findMany({
      skip,
      take: limit,
      where,
      orderBy: { createdAt: 'desc' },
      include: { city: true, district: true, state: true, country: true }, // ✅ include associations
    }),
    this.prisma.generalPinCode.count({ where }),
  ]);

  return {
    items: pincodes.map(p => ({
      id: p.id,
      iplCityId: p.iplCityId,
      iplDistrictId: p.iplDistrictId,
      iplStateId: p.iplStateId,
      iplCountryId: p.iplCountryId,
      cityId: p.cityId,
      districtId: p.districtId,
      stateId: p.stateId,
      countryId: p.countryId,
      code: p.code,
      active: p.active,
      createdBy: p.createdBy,
      updatedBy: p.updatedBy,
      deleted: p.deleted,
      city: p.city
        ? { id: p.city.id, name: p.city.name, displayName: p.city.displayName }
        : null,
      district: p.district
        ? { id: p.district.id, name: p.district.name, displayName: p.district.displayName }
        : null,
      state: p.state
        ? { id: p.state.id, name: p.state.name, displayName: p.state.displayName }
        : null,
      country: p.country
        ? { id: p.country.id, name: p.country.name, displayName: p.country.displayName }
        : null,
    })),
    total,
    page,
    limit,
  };
}


  async createGeneralCity(dto: CreateGeneralCityDto) {
    try {
      const iplCityId = await generateIplId({
        prefixSource: dto.name,
        model: this.prisma.generalCity,
        fieldName: 'iplCityId',
      });

      // Build data object
      const data: any = {
        iplCityId,
        districtId: dto.districtId,
        name: dto.name,
        iplDistrictId:dto.iplDistrictId,
        active: dto.active ?? true,
      };

      // Include displayName only if defined
      if (dto.displayName !== undefined) {
        data.displayName = dto.displayName;
      }

      return await this.prisma.generalCity.create({ data });
    } catch (error: any) {
      if (error.code === "P2002") {
        const target = Array.isArray(error.meta?.target)
          ? (error.meta?.target as string[]).join(", ")
          : "field";

        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `GeneralCity with this ${target} already exists`,
        });
      }

      if (error.code === "P2003") {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `Referenced district with ID ${dto.districtId} does not exist`,
        });
      }

      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || "Internal server error",
      });
    }
  }

 async listCityAll() {
  const cities = await this.prisma.generalCity.findMany({
    include: { district: { include: { state: true } } }, 
  });

  if (cities.length === 0) throw new NotFoundException('No City value found');

  return {
    items: cities.map(c => ({
      id: c.id,
      iplCityId: c.iplCityId,
      districtId: c.districtId,
      name: c.name,
      displayName: c.displayName,
      active: c.active,
      createdBy: c.createdBy,
      updatedBy: c.updatedBy,
      deleted: c.deleted,
      district: c.district
        ? {
            id: c.district.id,
            iplDistrictId: c.district.iplDistrictId,
            name: c.district.name,
            displayName: c.district.displayName,
            state: c.district.state
              ? {
                  id: c.district.state.id,
                  iplStateId: c.district.state.iplStateId,
                  name: c.district.state.name,
                  displayName: c.district.state.displayName,
                }
              : null,
          }
        : null,
    })),
  };
}

  async getCity(id: string) {
  const city = await this.prisma.generalCity.findUnique({
    where: { id },
    include: { district: { include: { state: true } } }, // Include associations
  });

  if (!city) throw new NotFoundException(`City with ID ${id} not found`);

  return {
    id: city.id,
    iplCityId: city.iplCityId,
    districtId: city.districtId,
    name: city.name,
    displayName: city.displayName,
    active: city.active,
    createdBy: city.createdBy,
    updatedBy: city.updatedBy,
    deleted: city.deleted,
    district: city.district
      ? {
          id: city.district.id,
          iplDistrictId: city.district.iplDistrictId,
          name: city.district.name,
          displayName: city.district.displayName,
          state: city.district.state
            ? {
                id: city.district.state.id,
                iplStateId: city.district.state.iplStateId,
                name: city.district.state.name,
                displayName: city.district.state.displayName,
              }
            : null,
        }
      : null,
  };
}
 async listCity(
  page: number,
  limit: number,
  filters: {
    name?: string;
    active?: boolean;
    createdBy?: string;
    updatedBy?: string;
    deleted?: boolean;
  }
): Promise<{ items: any[]; total: number }> {
  const where: any = {};

  if (filters.name) {
    where.name = { contains: filters.name, mode: 'insensitive' };
  }

  if (filters.active !== undefined) {
    where.active = filters.active;
  }
  if (filters.createdBy) {
    where.createdBy = filters.createdBy;
  }
  if (filters.updatedBy) {
    where.updatedBy = filters.updatedBy;
  }
  if (filters.deleted !== undefined) {
    where.deleted = filters.deleted;
  }

  const [items, total] = await this.prisma.$transaction([
    this.prisma.generalCity.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        district: {
          include: {
            state: true, // include the state of the district
          },
        },
      },
    }),
    this.prisma.generalCity.count({ where }),
  ]);

  // Map results to match your proto structure
  const mappedItems = items.map(city => ({
    id: city.id,
    iplCityId: city.iplCityId,
    name: city.name,
    displayName: city.displayName,
    active: city.active,
    deleted: city.deleted,
    district: city.district
      ? {
          id: city.district.id,
          iplDistrictId: city.district.iplDistrictId,
          name: city.district.name,
          displayName: city.district.displayName,
          active: city.district.active,
          state: city.district.state
            ? {
                id: city.district.state.id,
                iplStateId: city.district.state.iplStateId,
                name: city.district.state.name,
                code: city.district.state.code,
                displayName: city.district.state.displayName,
              }
            : null,
        }
      : null,
  }));

  return { items: mappedItems, total };
}


  async updateCity(id: string, dto: UpdateGeneralCityDto) {
    // Find existing city
    const existing = await this.prisma.generalCity.findUnique({ where: { id } });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `City with ID ${id} not found`,
      });
    }

    // Check for duplicate name in the same district
    if (dto.name && dto.name !== existing.name) {
      const duplicate = await this.prisma.generalCity.findFirst({
        where: {
          districtId: dto.districtId ?? existing.districtId,
          name: dto.name,
          deleted: false,
          NOT: { id },
        },
      });

      if (duplicate) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `City with name "${dto.name}" already exists in this district`,
        });
      }
    }

    // Update city
    return this.prisma.generalCity.update({
      where: { id },
      data: {
        districtId: dto.districtId ?? existing.districtId,
        name: dto.name ?? existing.name,
        displayName: dto.displayName ?? existing.displayName,
        active: dto.active ?? existing.active,
      },
    });
  }



  async deleteCity(id: string) {

    const existing = await this.prisma.generalCity.findUnique({
      where: { id },
    });

    if (!existing) throw new NotFoundException(`City with ID ${id} not found`);

    await this.prisma.generalCity.delete({
      where: { id },
    });

    return { message: `City with ID ${id} deleted successfully` };
  }

 async citySearch(dto: SearchGeneralCityDto) {
  const { page = 1, limit = 10, search } = dto;
  const skip = (page - 1) * limit;
  const where: any = { deleted: false };

  if (search && search.trim() !== '') {
    const term = search.trim();
    where.OR = [
      { name: { contains: term, mode: 'insensitive' } },
    ];
  }

  const [cities, total] = await this.prisma.$transaction([
    this.prisma.generalCity.findMany({
      skip,
      take: limit,
      where,
      include: { district: { include: { state: true } } }, // Include associations
      orderBy: { createdAt: 'desc' },
    }),
    this.prisma.generalCity.count({ where }),
  ]);

  return {
    items: cities.map(c => ({
      id: c.id,
      iplCityId: c.iplCityId,
      districtId: c.districtId,
      name: c.name,
      displayName: c.displayName,
      active: c.active,
      createdBy: c.createdBy,
      updatedBy: c.updatedBy,
      deleted: c.deleted,
      district: c.district
        ? {
            id: c.district.id,
            iplDistrictId: c.district.iplDistrictId,
            name: c.district.name,
            displayName: c.district.displayName,
            state: c.district.state
              ? {
                  id: c.district.state.id,
                  iplStateId: c.district.state.iplStateId,
                  name: c.district.state.name,
                  displayName: c.district.state.displayName,
                }
              : null,
          }
        : null,
    })),
    total,
    page,
    limit,
  };
}



  async createRTO(dto: CreateRTODto) {
    try {
      // Generate IPL RTO ID
      const iplRtoId = await generateIplId({
        prefixSource: dto.displayName,
        model: this.prisma.motorRto,
        fieldName: 'iplRtoId',
      });

      // Create RTO
      const rto = await this.prisma.motorRto.create({
        data: {
          iplRtoId,
           name: dto.name,          
        rtoCode: dto.rtoCode,
          iplCityId: dto.iplCityId,
          iplDistrictId: dto.iplDistrictId,
          iplStateId: dto.iplStateId,
          cityId: dto.cityId,
          districtId: dto.districtId,
          stateId: dto.stateId,
          displayName: dto.displayName,
          active: dto.active ?? true,
          rtoRegionId: dto.rtoRegionId,
          iplRtoRegionId: dto.iplRtoRegionId,
          rtoZoneId: dto.rtoZoneId,
          iplRtoZoneId: dto.iplRtoZoneId,
        },
      });

      return rto;
    } catch (error: any) {
      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || "Internal server error",
      });
    }
  }

 async listRTOAll() {
  const rtos = await this.prisma.motorRto.findMany({
    include: {
      city: true,
      district: true,
      state: true,
      rtoRegion: true,
      rtoZone: true,
    },
  });

  if (rtos.length === 0) {
    throw new NotFoundException('No RTO value found');
  }

  const items = rtos.map(rto => ({
    id: rto.id,
    name: rto.name,
    displayName: rto.displayName,
    active: rto.active,
    deleted: rto.deleted,
    cityId: rto.cityId,
    districtId: rto.districtId,
    stateId: rto.stateId,
    iplRtoId: rto.iplRtoId,
    iplCityId: rto.iplCityId,
    iplDistrictId: rto.iplDistrictId,
    iplStateId: rto.iplStateId,
    rtoRegionId: rto.rtoRegionId,
    iplRtoRegionId: rto.iplRtoRegionId,
    rtoZoneId: rto.rtoZoneId,
    iplRtoZoneId: rto.iplRtoZoneId,
    city: rto.city ? { id: rto.city.id, name: rto.city.name, displayName: rto.city.displayName } : null,
    district: rto.district ? { id: rto.district.id, name: rto.district.name, displayName: rto.district.displayName } : null,
    state: rto.state ? { id: rto.state.id, name: rto.state.name, displayName: rto.state.displayName } : null,
    rtoRegion: rto.rtoRegion ? { id: rto.rtoRegion.id, keyName: rto.rtoRegion.keyName } : null,
    rtoZone: rto.rtoZone ? { id: rto.rtoZone.id, keyName: rto.rtoZone.keyName } : null,
  }));
  return {
    items,
    total: items.length,
  };
}


 async getRTO(id: string) {
  const rto = await this.prisma.motorRto.findUnique({
    where: { id },
    include: {
      city: true,       // include city details
      district: true,   // include district details
      state: true,      // include state details
      rtoRegion: true,  // include RTO region details
      rtoZone: true,    // include RTO zone details
    },
  });

  if (!rto) throw new NotFoundException(`RTO with ID ${id} not found`);

  return {
    id: rto.id,
    displayName: rto.displayName,
    name: rto.name,
    rtoCode: rto.rtoCode,
    active: rto.active,
    deleted: rto.deleted,
    iplRtoId: rto.iplRtoId,
    iplCityId: rto.iplCityId,
    iplDistrictId: rto.iplDistrictId,
    iplStateId: rto.iplStateId,
    rtoRegionId: rto.rtoRegionId,
    iplRtoRegionId: rto.iplRtoRegionId,
    rtoZoneId: rto.rtoZoneId,
    iplRtoZoneId: rto.iplRtoZoneId,
    city: rto.city
      ? { id: rto.city.id, name: rto.city.name, displayName: rto.city.displayName }
      : null,
    district: rto.district
      ? { id: rto.district.id, name: rto.district.name, displayName: rto.district.displayName }
      : null,
    state: rto.state
      ? { id: rto.state.id, name: rto.state.name, displayName: rto.state.displayName }
      : null,
    rtoRegion: rto.rtoRegion
      ? { id: rto.rtoRegion.id, keyName: rto.rtoRegion.keyName }
      : null,
    rtoZone: rto.rtoZone
      ? { id: rto.rtoZone.id, keyName: rto.rtoZone.keyName}
      : null,
  };
}


 async listRTO(
  page: number,
  limit: number,
  filters: {
    active?: boolean;
    deleted?: boolean;
    createdBy?: string;
    updatedBy?: string;
    cityId?: string;
    districtId?: string;
    stateId?: string;
    iplRtoId?: string;
    displayName?: string; 
  }
): Promise<{ items: any[]; total: number }> {
  const where: any = {};

  // Basic filters
  if (filters.active !== undefined) where.active = filters.active;
  if (filters.deleted !== undefined) where.deleted = filters.deleted;
  if (filters.createdBy) where.createdBy = filters.createdBy;
  if (filters.updatedBy) where.updatedBy = filters.updatedBy;

  // Location filters
  if (filters.cityId) where.cityId = filters.cityId;
  if (filters.districtId) where.districtId = filters.districtId;
  if (filters.stateId) where.stateId = filters.stateId;

  // IPL RTO filter
  if (filters.iplRtoId) where.iplRtoId = filters.iplRtoId;

  // Partial search on display name
  if (filters.displayName) {
    where.displayName = { contains: filters.displayName, mode: 'insensitive' };
  }

  const skip = (page - 1) * limit;

  const [rtoItems, total] = await this.prisma.$transaction([
    this.prisma.motorRto.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        city: true,
        district: true,
        state: true,
        rtoRegion: true,
        rtoZone: true,
      },
    }),
    this.prisma.motorRto.count({ where }),
  ]);

  // Map to structured response
  const items = rtoItems.map((rto) => ({
    id: rto.id,
    displayName: rto.displayName,
    name: rto.name,
    rtoCode: rto.rtoCode,
    active: rto.active,
    deleted: rto.deleted,
    iplRtoId: rto.iplRtoId,
    iplCityId: rto.iplCityId,
    iplDistrictId: rto.iplDistrictId,
    iplStateId: rto.iplStateId,
    rtoRegionId: rto.rtoRegionId,
    iplRtoRegionId: rto.iplRtoRegionId,
    rtoZoneId: rto.rtoZoneId,
    iplRtoZoneId: rto.iplRtoZoneId,
    city: rto.city
      ? { id: rto.city.id, name: rto.city.name, displayName: rto.city.displayName }
      : null,
    district: rto.district
      ? { id: rto.district.id, name: rto.district.name, displayName: rto.district.displayName }
      : null,
    state: rto.state
      ? { id: rto.state.id, name: rto.state.name, displayName: rto.state.displayName }
      : null,
    rtoRegion: rto.rtoRegion
      ? { id: rto.rtoRegion.id, keyName: rto.rtoRegion.keyName }
      : null,
    rtoZone: rto.rtoZone
      ? { id: rto.rtoZone.id, keyName: rto.rtoZone.keyName }
      : null,
  }));

  return { items, total };
}



  async updateRTO(id: string, dto: UpdateRTODto) {
    // Find existing RTO
    const existing = await this.prisma.motorRto.findUnique({ where: { id } });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `RTO with ID ${id} not found`,
      });
    }

    // Update RTO
    return this.prisma.motorRto.update({
      where: { id },
      data: {
        displayName: dto.displayName ?? existing.displayName,
        cityId: dto.cityId ?? existing.cityId,
        districtId: dto.districtId ?? existing.districtId,
        stateId: dto.stateId ?? existing.stateId,
        iplCityId: dto.iplCityId ?? existing.iplCityId,
        iplDistrictId: dto.iplDistrictId ?? existing.iplDistrictId,
        iplStateId: dto.iplStateId ?? existing.iplStateId,
        active: dto.active ?? existing.active,
        updatedAt: new Date(),
      },
    });
  }




  async deleteRTO(id: string) {

    const existing = await this.prisma.motorRto.findUnique({
      where: { id },
    });

    if (!existing) throw new NotFoundException(`RTO with ID ${id} not found`);

    await this.prisma.motorRto.delete({
      where: { id },
    });

    return { message: `RTO with ID ${id} deleted successfully` };
  }


 async RTOSearch(dto: SearchGeneralRTODto) {
  const { page = 1, limit = 10, search } = dto;
  const skip = (page - 1) * limit;
  const where: any = { deleted: false };

  if (search && search.trim() !== '') {
    const term = search.trim();
    where.OR = [
      { displayName: { contains: term, mode: 'insensitive' } },
      { iplRtoId: { contains: term, mode: 'insensitive' } },
      { iplCityId: { contains: term, mode: 'insensitive' } },
      { iplDistrictId: { contains: term, mode: 'insensitive' } },
      { iplStateId: { contains: term, mode: 'insensitive' } },
    ];
  }

  const [rtoItems, total] = await this.prisma.$transaction([
    this.prisma.motorRto.findMany({
      skip,
      take: limit,
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        city: true,
        district: true,
        state: true,
        rtoRegion: true,
        rtoZone: true,
      },
    }),
    this.prisma.motorRto.count({ where }),
  ]);

  const items = rtoItems.map((rto) => ({
    id: rto.id,
    displayName: rto.displayName,
    name: rto.name,
    rtoCode: rto.rtoCode,
    active: rto.active,
    deleted: rto.deleted,
    iplRtoId: rto.iplRtoId,
    iplCityId: rto.iplCityId,
    iplDistrictId: rto.iplDistrictId,
    iplStateId: rto.iplStateId,
    rtoRegionId: rto.rtoRegionId,
    iplRtoRegionId: rto.iplRtoRegionId,
    rtoZoneId: rto.rtoZoneId,
    iplRtoZoneId: rto.iplRtoZoneId,
    city: rto.city
      ? { id: rto.city.id, name: rto.city.name, displayName: rto.city.displayName }
      : null,
    district: rto.district
      ? { id: rto.district.id, name: rto.district.name, displayName: rto.district.displayName }
      : null,
    state: rto.state
      ? { id: rto.state.id, name: rto.state.name, displayName: rto.state.displayName }
      : null,
    rtoRegion: rto.rtoRegion
      ? { id: rto.rtoRegion.id, keyName: rto.rtoRegion.keyName}
      : null,
    rtoZone: rto.rtoZone
      ? { id: rto.rtoZone.id, keyName: rto.rtoZone.keyName}
      : null,
  }));

  return { items, total, page, limit };
}



  async createGeneralKeyValueCategory(dto: CreateGeneralKeyValueCategoryDto) {
    try {
      // Generate the auto-increment ID dynamically
      const iplIdFormat = await generateIplId({
        prefixSource: dto.categoryName,
        model: this.prisma.generalKeyValueCategory,
        fieldName: 'iplIdFormat',
      });

      return await this.prisma.generalKeyValueCategory.create({
        data: {
          categoryName: dto.categoryName,
          iplIdFormat,
          description: dto.description,
          active: dto.active ?? true,
        },
      });
    } catch (err: any) {
      if (err.code === 'P2002') {
        // Unique constraint error
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `General Key Value Category with this ${err.meta?.target?.join(', ')} already exists`,
        });
      }

      // fallback for unknown errors
      throw new RpcException({
        code: status.INTERNAL,
        message: err.message || 'Internal server error',
      });
    }
  }



  async listGeneralKeyValueCategoryAll() {
    const category = await this.prisma.generalKeyValueCategory.findMany();

    if (category.length === 0) throw new NotFoundException('No category key value found');

    return { items: category };
  }

  async getGeneralKeyValueCategory(id: string) {
    const category = await this.prisma.generalKeyValueCategory.findUnique({
      where: { id },
    });
    if (!category) throw new NotFoundException(`General Key Value Category with ID ${id} not found`);
    return category;
  }
  async listGeneralKeyValueCategory(
    page: number,
    limit: number,
    filters: Record<string, any>
  ) {
    const skip = (page - 1) * limit;

    const where: any = { deleted: false, ...filters };

    if (filters.categoryName) {
      where.categoryName = { contains: filters.categoryName, mode: 'insensitive' };
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.generalKeyValueCategory.findMany({
        skip,
        take: limit,
        where,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.generalKeyValueCategory.count({ where }),
    ]);

    return { items, total, page, limit };
  }
  async updateGeneralKeyValueCategory(id: string, dto: UpdateGeneralKeyValueCategoryDto) {
    const existing = await this.prisma.generalKeyValueCategory.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `General Key Value Category with ID ${id} not found`,
      });
    }

    try {
      // Check for duplicate categoryName if it's changing
      if (dto.categoryName && dto.categoryName !== existing.categoryName) {
        const duplicate = await this.prisma.generalKeyValueCategory.findUnique({
          where: { categoryName: dto.categoryName },
        });
        if (duplicate) {
          throw new RpcException({
            code: status.ALREADY_EXISTS,
            message: `Category name "${dto.categoryName}" already exists`,
          });
        }
      }

      return await this.prisma.generalKeyValueCategory.update({
        where: { id },
        data: {
          categoryName: dto.categoryName ?? existing.categoryName,
          iplIdFormat: dto.iplIdFormat ?? existing.iplIdFormat,
          description: dto.description ?? existing.description,
          active: dto.active ?? existing.active,
        },
      });
    } catch (err: any) {
      // fallback for unexpected errors
      throw new RpcException({
        code: status.INTERNAL,
        message: err.message || 'Internal server error',
      });
    }
  }

  async deleteGeneralkeyValueCategory(id: string) {

    const existingGeneralKeyValueCategory = await this.prisma.generalKeyValueCategory.findUnique({
      where: { id },
    });

    if (!existingGeneralKeyValueCategory) throw new NotFoundException(`General Key Value Category with ID ${id} not found`);

    await this.prisma.generalKeyValueCategory.delete({
      where: { id },
    });

    return { message: `General Key Value Category with ID ${id} deleted successfully` };
  }


  async createGeneralKeyValueStore(dto: CreateKeyValueStoreDto) {
    try {
      // Optional: Validate category exists first
      const category = await this.prisma.generalKeyValueCategory.findUnique({
        where: { id: dto.categoryId },
      });
      if (!category) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `Category with ID ${dto.categoryId} not found`,
        });
      }

      const iplId = await generateIplId({
        prefixSource: dto.keyName,
        model: this.prisma.generalKeyValueStore,
        fieldName: 'iplId',
      });

      return await this.prisma.generalKeyValueStore.create({
        data: {
          categoryId: dto.categoryId,
          keyName: dto.keyName,
          iplId,
          parentKeyId: dto.parentKeyId ?? null,
          sortOrder: dto.sortOrder ?? 0,
          active: dto.active ?? true,
        },
      });
    } catch (err: any) {
      // Prisma foreign key constraint
      if (err.code === 'P2003') {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `Category with ID ${dto.categoryId} does not exist`,
        });
      }

      // Other unknown errors
      throw new RpcException({
        code: status.INTERNAL,
        message: err.message || 'Internal server error',
      });
    }
  }


  async listGeneralKeyValueStore() {
  const stores = await this.prisma.generalKeyValueStore.findMany({
    include: {
      category: true, 
    },
  });

  if (stores.length === 0) throw new NotFoundException('No key-value store found');

  const items = stores.map((store) => ({
    id: store.id,
    categoryId: store.categoryId,
    keyName: store.keyName,
    parentKeyId: store.parentKeyId,
    sortOrder: store.sortOrder,
    active: store.active,
    category: store.category
      ? { id: store.category.id, categoryName: store.category.categoryName }
      : null,
  }));

  return { items };
}


  async getGeneralKeyValueStore(id: string) {
  const store = await this.prisma.generalKeyValueStore.findUnique({
    where: { id },
    include: { category: true }, 
  });

  if (!store) throw new NotFoundException(`Category Key Value with ID ${id} not found`);

  return {
    id: store.id,
    categoryId: store.categoryId,
    keyName: store.keyName,
    iplId: store.iplId,
    parentKeyId: store.parentKeyId,
    sortOrder: store.sortOrder,
    active: store.active,
    category: store.category
      ? { id: store.category.id, categoryName: store.category.categoryName }
      : null,
  };
}

async listGeneralKeyValueStoreAll(
  page: number,
  limit: number,
  filters: Record<string, any>
) {
  const skip = (page - 1) * limit;

  const where: any = { deleted: false };

  // Apply filters
  if (filters.keyName) {
    where.keyName = { contains: filters.keyName, mode: 'insensitive' };
  }
  if (filters.categoryId) {
    where.categoryId = filters.categoryId.trim();
  }
  if (filters.active !== undefined) where.active = filters.active;

  const [items, total] = await this.prisma.$transaction([
    this.prisma.generalKeyValueStore.findMany({
      skip,
      take: limit,
      where,
      orderBy: { createdAt: 'desc' },
      include: { category: true }, 
    }),
    this.prisma.generalKeyValueStore.count({ where }),
  ]);

  // Format response
  const responseItems = items.map((store) => ({
    id: store.id,
    categoryId: store.categoryId,
    keyName: store.keyName,
    iplId: store.iplId,
    parentKeyId: store.parentKeyId,
    sortOrder: store.sortOrder,
    active: store.active,
    category: store.category
      ? { id: store.category.id, categoryName: store.category.categoryName }
      : null,
  }));

  return { items: responseItems, total, page, limit };
}



  async updateGeneralKeyValueStore(id: string, dto: UpdateGeneralKeyValueStoreDto) {
    try {
      const existing = await this.prisma.generalKeyValueStore.findUnique({
        where: { id },
      });

      if (!existing) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `KeyValue Store with ID ${id} not found`,
        });
      }

      // Check for duplicates if keyName or categoryId is being updated
      if ((dto.keyName && dto.keyName !== existing.keyName) ||
        (dto.categoryId && dto.categoryId !== existing.categoryId)) {
        const duplicate = await this.prisma.generalKeyValueStore.findFirst({
          where: {
            keyName: dto.keyName ?? existing.keyName,
            categoryId: dto.categoryId ?? existing.categoryId,
          },
        });
        if (duplicate) {
          throw new RpcException({
            code: status.ALREADY_EXISTS,
            message: `Key name "${dto.keyName}" already exists in this category`,
          });
        }
      }

      return await this.prisma.generalKeyValueStore.update({
        where: { id },
        data: {
          categoryId: dto.categoryId ?? existing.categoryId,
          keyName: dto.keyName ?? existing.keyName,
          parentKeyId: dto.parentKeyId ?? existing.parentKeyId,
          sortOrder: dto.sortOrder ?? existing.sortOrder,
          active: dto.active ?? existing.active,
        },
      });
    } catch (err: any) {
      if (err instanceof RpcException) throw err;

      throw new RpcException({
        code: status.INTERNAL,
        message: err.message || 'Internal server error',
      });
    }
  }


  async deleteGeneralKeyValueStore(id: string) {

    const existingCategoryKeyValue = await this.prisma.generalKeyValueStore.findUnique({
      where: { id },
    });

    if (!existingCategoryKeyValue) throw new NotFoundException(`Category Key Value with ID ${id} not found`);

    await this.prisma.generalKeyValueStore.delete({
      where: { id },
    });

    return { message: `Category Key Value with ID ${id} deleted successfully` };
  }

 async GeneralkeyValueStoreSearch(dto: SearchGeneralKeyValueStoreDto) {
  const { page = 1, limit = 10, search } = dto;
  const skip = (page - 1) * limit;
  const where: any = { deleted: false };

  if (search && search.trim() !== '') {
    const term = search.trim();
    where.OR = [
      { keyName: { contains: term, mode: 'insensitive' } },
      { iplId: { contains: term, mode: 'insensitive' } },
      { categoryId: { contains: term, mode: 'insensitive' } },
    ];
  }

  const [items, total] = await this.prisma.$transaction([
    this.prisma.generalKeyValueStore.findMany({
      skip,
      take: limit,
      where,
      orderBy: { createdAt: 'desc' },
      include: { category: true }, 
    }),
    this.prisma.generalKeyValueStore.count({ where }),
  ]);

  // Format response
  const responseItems = items.map((store) => ({
    id: store.id,
    categoryId: store.categoryId,
    keyName: store.keyName,
    iplId: store.iplId,
    parentKeyId: store.parentKeyId,
    sortOrder: store.sortOrder,
    active: store.active,
    category: store.category
      ? { id: store.category.id, categoryName: store.category.categoryName }
      : null,
  }));

  return { items: responseItems, total, page, limit };
}





      // ---------------- General Bank ----------------
  async createGeneralBank(dto: CreateGeneralBankDto) {
      return this.prisma.generalBank.create({
    data: {
      iplBankId: dto.iplBankId,
      name: dto.name,
      active: dto.active ?? true,
      deleted: dto.deleted ?? false,
      createdBy: dto.createdBy,
    },
  }); 
 }

  async getGeneralBank(iplBankId: string) {
    const generalBank = await this.prisma.generalBank.findFirst({ where: { iplBankId } });
    if (!generalBank) throw new NotFoundException(`generalBank with ID ${iplBankId} not found`);
    return generalBank;
  }

  async updateBank(dto: { iplBankId: string } & UpdateGeneralBankDto) {
   const existing = await this.prisma.generalBank.findFirst({
      where: { iplBankId: dto.iplBankId }, 
    })
        if (!existing) throw new NotFoundException(`bank with ID ${dto.iplBankId} not found`);
    return this.prisma.generalBank.update({
      where: { id: existing.id },
      data: { ...dto , iplBankId: undefined },
    });
  }

async listGeneralBank(page: number, limit: number) {
  const skip = (page - 1) * limit;

  const [items, totalItems] = await Promise.all([
    this.prisma.generalBank.findMany({
      skip,
      take: limit,
      where: { deleted: false },
    }),
    this.prisma.generalBank.count({ where: { deleted: false } }),
  ]);

  return { items, totalItems };
}


  async deleteGeneralBank(iplBankId: string) {
    const existing = await this.prisma.generalBank.findFirst({ where: { iplBankId } });
    if (!existing) throw new NotFoundException(`Bank with ID ${iplBankId} not found`);
    await this.prisma.generalBank.delete({ where: {id: existing.id  } });
    return {};
  }



  async createGeneralFinancerListMaster(dto: CreateGeneralFinancerListDto) {
  try {
    const iplFinancerId = await generateIplId({
      prefixSource: dto.name,
      model: this.prisma.generalFinancerList,
      fieldName: 'iplFinancerId',
    });

    const financer = await this.prisma.generalFinancerList.create({
      data: {
        iplFinancerId,
        name: dto.name,
        sortOrder: dto.sortOrder ?? 0,
        active: dto.active ?? true,
      },
    });

    return financer;
  } catch (error: any) {
    throw new RpcException({
      code: status.INTERNAL,
      message: error.message || "Internal server error",
    });
  }
}

  async listGeneralFinancerListMasterAll() {
  const financer = await this.prisma.generalFinancerList.findMany();

  if (financer.length === 0) throw new NotFoundException('No Financer List Master value found');

  return { items: financer };
}
  async getGeneralFinancerListMaster(id: string) {
    const financer = await this.prisma.generalFinancerList.findUnique({
      where: { id },
    });
    if (!financer) throw new NotFoundException(`Financer List Master  with ID ${id} not found`);
    return financer;
  }

async listGeneralFinancerListMaster(
  page: number,
  limit: number,
  filters: {
    active?: boolean;
    deleted?: boolean;
    createdBy?: string;
    updatedBy?: string;
    name?: string; 
  },
  sort?: number 
): Promise<{ items: any[]; total: number }> {
  const where: any = {};

  // Basic filters
  if (filters.active !== undefined) where.active = filters.active;
  if (filters.deleted !== undefined) where.deleted = filters.deleted;
  if (filters.createdBy) where.createdBy = filters.createdBy;
  if (filters.updatedBy) where.updatedBy = filters.updatedBy;

  if (filters.name) {
    where.name = {
      contains: filters.name,
      mode: 'insensitive',
    };
  }

  const skip = (page - 1) * limit;

  // Decide order direction
  const sortDirection = sort === 1 ? 'desc' : 'asc';

  const [items, total] = await this.prisma.$transaction([
    this.prisma.generalFinancerList.findMany({
      where,
      skip,
      take: limit,
      orderBy: [
        { sortOrder: sortDirection }, 
        { name: sortDirection },     
      ],
    }),
    this.prisma.generalFinancerList.count({ where }),
  ]);

  return { items, total };
}


  async updateGeneralFinancerListMaster(id: string, dto: UpdateGeneralFinancerListDto) {
  const existing = await this.prisma.generalFinancerList.findUnique({ where: { id } });

  if (!existing) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `Financer List Master with ID ${id} not found`,
    });
  }

  return this.prisma.generalFinancerList.update({
    where: { id },
    data: {
      name: dto.name ?? existing.name,
      sortOrder: dto.sortOrder ?? existing.sortOrder,
      active: dto.active ?? existing.active,
      updatedAt: new Date(),
    },
  });
}



  async deleteGeneralFinancerListMaster(id: string) {
  const existing = await this.prisma.generalFinancerList.findUnique({
    where: { id },
  });

  if (!existing) throw new NotFoundException(`Financer List Master with ID ${id} not found`);

  await this.prisma.generalFinancerList.delete({
    where: { id },
  });

  return { message: `Financer List Master with ID ${id} deleted successfully` };
}


  async GeneralFinancerListMasterSearch(dto: SearchGeneralFinancerListDto) {
  const { page = 1, limit = 10, search } = dto;
  const skip = (page - 1) * limit;
  const where: any = { deleted: false };

  if (search && search.trim() !== '') {
    const term = search.trim();
    where.OR = [
      { name: { contains: term, mode: 'insensitive' } },
    ];
  }

  const [items, total] = await this.prisma.$transaction([
    this.prisma.generalFinancerList.findMany({
      skip,
      take: limit,
      where,
      orderBy: { createdAt: 'desc' },
    }),
    this.prisma.generalFinancerList.count({ where }),
  ]);

  return { items, total, page, limit };
}

 async createGeneralAddons(dto: CreateAddonsDto) {
  try {
    const iplAddonId = await generateIplId({
      prefixSource: dto.name,
      model: this.prisma.generalAddon,
      fieldName: 'iplAddonId', 
    });

    const addons = await this.prisma.generalAddon.create({
      data: {
        iplAddonId,
        name: dto.name,
        description: dto.description,
        autoApply: dto.autoApply,
        mandatory: dto.mandatory,
        active: dto.active ?? true,
      },
    });

    return addons;
  } catch (error: any) {
    throw new RpcException({
      code: status.INTERNAL,
      message: error.message || "Internal server error",
    });
  }
}


  async listGeneralAddonsAll() {
  const financer = await this.prisma.generalAddon.findMany();

  if (financer.length === 0) throw new NotFoundException('No Addons value found');

  return { items: financer };
}
  async getGeneralAddons(id: string) {
    const financer = await this.prisma.generalAddon.findUnique({
      where: { id },
    });
    if (!financer) throw new NotFoundException(`Addons  with ID ${id} not found`);
    return financer;
  }

async listGeneralAddons(
  page: number,
  limit: number,
  filters: {
    active?: boolean;
    deleted?: boolean;
    createdBy?: string;
    updatedBy?: string;
    name?: string;
    description?: string;
    autoApply?: boolean;
    mandatory?: boolean;
  },
  sort?: number
): Promise<{ items: any[]; total: number }> {
  const where: any = {};

  // Apply filters
  if (filters.active !== undefined) where.active = filters.active;
  if (filters.deleted !== undefined) where.deleted = filters.deleted;
  if (filters.createdBy) where.createdBy = filters.createdBy;
  if (filters.updatedBy) where.updatedBy = filters.updatedBy;
  if (filters.autoApply !== undefined) where.autoApply = filters.autoApply;
  if (filters.mandatory !== undefined) where.mandatory = filters.mandatory;

  if (filters.name) {
    where.name = {
      contains: filters.name,
      mode: "insensitive",
    };
  }

  if (filters.description) {
    where.description = {
      contains: filters.description,
      mode: "insensitive",
    };
  }

  const skip = (page - 1) * limit;

  // Sorting by name
  const sortDirection = sort === 1 ? "desc" : "asc";

  const [items, total] = await this.prisma.$transaction([
    this.prisma.generalAddon.findMany({
      where,
      skip,
      take: limit,
      orderBy: { name: sortDirection },
    }),
    this.prisma.generalAddon.count({ where }),
  ]);

  return { items, total };
}


  async updateGeneralAddons(id: string, dto: UpdateAddonsDto) {
  const existing = await this.prisma.generalAddon.findUnique({ where: { id } });

  if (!existing) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `Addon with ID ${id} not found`,
    });
  }

  return this.prisma.generalAddon.update({
    where: { id },
    data: {
      name: dto.name ?? existing.name,
      description: dto.description ?? existing.description,
      autoApply: dto.autoApply ?? existing.autoApply,
      mandatory: dto.mandatory ?? existing.mandatory,
      active: dto.active ?? existing.active,
      updatedAt: new Date(),
    },
  });
}




  async deleteGeneralAddons(id: string) {
  const existing = await this.prisma.generalAddon.findUnique({
    where: { id },
  });

  if (!existing) throw new NotFoundException(`Addons with ID ${id} not found`);

  await this.prisma.generalAddon.delete({
    where: { id },
  });

  return { message: `Addons with ID ${id} deleted successfully` };
}


  async GeneralAddonsSearch(dto: SearchAddonsDto) {
  const { page = 1, limit = 10, search } = dto;
  const skip = (page - 1) * limit;
  const where: any = { deleted: false };

  if (search && search.trim() !== '') {
    const term = search.trim();
    where.OR = [
      { name: { contains: term, mode: 'insensitive' } },
    ];
  }

  const [items, total] = await this.prisma.$transaction([
    this.prisma.generalAddon.findMany({
      skip,
      take: limit,
      where,
      orderBy: { createdAt: 'desc' },
    }),
    this.prisma.generalAddon.count({ where }),
  ]);

  return { items, total, page, limit };
}



  async createBranchWithAddress(dto: CreateBranchWithAddressDto) {
    return this.prisma.$transaction(async (tx) => {
      const branch = await tx.generalBankBranch.create({
        data: {
          iplBankBranchId: dto.branch.iplBankBranchId,
          iplBankId: dto.branch.iplBankId,
          bankId: dto.branch.bankId,
          name: dto.branch.name,
          code: dto.branch.code,
          active: dto.branch.active ?? true,
          deleted: dto.branch.deleted ?? false,
          createdBy: dto.branch.createdBy,
        },
      });

      const address = await tx.generalAddress.create({
        data: {
          addressLine1: dto.address.addressLine1,
          addressLine2: dto.address.addressLine2,
          landmark: dto.address.landmark,
          pinCodeId: dto.address.pinCodeId,
          cityId: dto.address.cityId,
          districtId: dto.address.districtId,
          stateId: dto.address.stateId,
          countryId: dto.address.countryId,
          latitude: dto.address.latitude,
          longitude: dto.address.longitude,
          createdBy: dto.address.createdBy,
        },
      });

      const entityTypeId = '1'; // static example
      await tx.generalAddressMapping.create({
        data: {
          addressId: address.id,
          entityId: branch.id,
          entityTypeId,
          createdBy: dto.branch.createdBy,
        },
      });

      return { branch, address };
    });
  }

  async getBranch(iplBankBranchId: string) {
    const branch = await this.prisma.generalBankBranch.findFirst({
      where: { iplBankBranchId },
      include: { addresses: true },
    });
    if (!branch) throw new NotFoundException(`Branch with ID ${iplBankBranchId} not found`);
    return branch;
  }

async updateBranch(dto: { iplBankBranchId: string } & UpdateBranchWithAddressDto) {
  const existing = await this.prisma.generalBankBranch.findFirst({
    where: { iplBankBranchId: dto.iplBankBranchId },
    include: { addresses: { include: { address: true } } },
  });
  if (!existing) throw new NotFoundException(`Branch with ID ${dto.iplBankBranchId} not found`);

  const existingMapping = existing.addresses[0]; // assume only one address

  return this.prisma.generalBankBranch.update({
    where: { id: existing.id },
    data: {
      ...dto.branch,
      iplBankBranchId: undefined,
      addresses: {
        update: {
          where: { id: existingMapping.id }, // mapping id
          data: {
            address: {
              update: { 
                ...dto.address,
                pinCodeId: dto.address.pinCodeId,
                cityId: dto.address.cityId,
                districtId: dto.address.districtId,
                stateId: dto.address.stateId,
                countryId: dto.address.countryId,
              },
            },
          },
        },
      },
    },
    include: { addresses: { include: { address: true } } },
  });
}


  async listBranch(page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [items, totalItems] = await Promise.all([
      this.prisma.generalBankBranch.findMany({
        skip,
        take: limit,
        where: { deleted: false },
        include: { addresses: true },
      }),
      this.prisma.generalBankBranch.count({ where: { deleted: false } }),
    ]);

    return { items, totalItems };
  }

  async deleteBranch(iplBankBranchId: string) {
    const existing = await this.prisma.generalBankBranch.findFirst({ where: { iplBankBranchId } });
    if (!existing) throw new NotFoundException(`Branch with ID ${iplBankBranchId} not found`);
    await this.prisma.generalBankBranch.delete({ where: { id: existing.id } });
    return {};
  }
}
