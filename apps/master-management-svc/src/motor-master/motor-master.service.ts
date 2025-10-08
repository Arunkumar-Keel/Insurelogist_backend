import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateMakeDto, UpdateMakeDto } from './dtos/motor-make.dto';
import { CreateModelDto, UpdateModelDto } from './dtos/motor-model.dto';
import { CreateVariantDto, UpdateVariantDto } from './dtos/motor-variant.dto';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBodyStyleDto, UpdateBodyStyleDto } from './dtos/motor-body-style.dto';
import { CreateBodyTypeDto, UpdateBodyTypeDto } from './dtos/motor-body-type.dto';
import { CreateInsurerDto, UpdateInsurerDto } from './dtos/insurer-master.dto';
import { CreateGeneralBankDto, UpdateGeneralBankDto } from './dtos/general-bank.dto';
import { CreateBranchWithAddressDto, UpdateBranchWithAddressDto } from './dtos/branch-address-map.dto';
import { handlePrismaError } from '@app/shared/helpers/prisma-error.helper';
import { RpcException } from '@nestjs/microservices';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import * as grpc from '@grpc/grpc-js';

@Injectable()
export class MotorMasterService {
  constructor(
    private readonly prisma: PrismaService
  ) { }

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
    try {
      const bodyType = await this.prisma.motorBodyType.findUnique({
        where: { iplBodyTypeId: dto.iplBodyTypeId },
      });

      if (!bodyType) {
        throw new RpcException(`Invalid 'iplBodyTypeId': ${dto.iplBodyTypeId}. Related MotorBodyType not found.`);
      }
    const iplIdFormat = await generateIplId({
      prefixSource: dto.name,
      model: this.prisma.motorBodyStyle,
      fieldName: 'iplIdFormat',
    });

      return await this.prisma.motorBodyStyle.create({
        data: {
          iplBodyStyleId: iplIdFormat,
          name: dto.name,
          iplBodyTypeId: dto.iplBodyTypeId,
          motorBodyTypeId: bodyType.id,
          active: dto.active ?? true,
        },
      });
    } catch (error) {
      handlePrismaError(error, 'BodyStyle');
    }
  }

  async getBodyStyle(id: string) {
    try {
      if (!id) {
      throw new RpcException({
        code: grpc.status.INVALID_ARGUMENT,
        message: 'BodyStyle ID is required.',
      });
    }
      const bodyStyle = await this.prisma.motorBodyStyle.findFirst({
        where: { id ,  active: true,
        deleted: false },
        include: {
          bodyType: {
            select: { id: true, name: true },
          },
        }
      });
if (!bodyStyle) {
      throw new RpcException(
        `Active BodyStyle with ID ${id} not found or has been deleted.`,
      );
    }
          return bodyStyle;
    } catch (error) {
      console.log('error', error)
      handlePrismaError(error, 'BodyStyle');
    }
  }

  async updateBodyStyle(dto: { id: string } & UpdateBodyStyleDto) {
    try {
      console.log('dtoooooo.id', dto.id);
      
          if (!dto.id) {
      throw new BadRequestException("BodyStyle ID is required");
    }
      const existing = await this.prisma.motorBodyStyle.findUnique({ where: { id: dto.id } });
      if (!existing) throw new NotFoundException(`BodyStyle with ID ${dto.id} not found`);
      return this.prisma.motorBodyStyle.update({
        where: { id: dto.id },
        data: { ...dto },

      });
    } catch (error) {
      handlePrismaError(error, 'BodyStyle');
    }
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


  async deleteBodyStyle(id: string) {
    const existing = await this.prisma.motorBodyStyle.findUnique({ where: { id } });
if (!existing) {
      throw new RpcException(`Body Style with ID ${id} not found`);
    }
    if (existing.deleted) {
      throw new RpcException(`Body Style with ID ${id} is already deleted`);
    }    
    await this.prisma.motorBodyStyle.update({
      where: { id },
      data: { deleted: true },
    });
        return {};
  }



  // ---------------- BODY TYPE ----------------
  async createBodyType(dto: CreateBodyTypeDto) {

    const iplIdFormat = await generateIplId({
      prefixSource: dto.name,
      model: this.prisma.motorBodyType,
      fieldName: 'iplIdFormat',
    });

    // Create the body style using resolved motorBodyTypeId
    return this.prisma.motorBodyType.create({
      data: {
        iplBodyTypeId: iplIdFormat,
        name: dto.name,
        active: dto.active ?? true,
      },
    });
  }

  async getBodyType(id: string) {
    if (!id) throw new BadRequestException("ID is required");

    const bodyType = await this.prisma.motorBodyType.findUnique({ where: { id } });
    if (!bodyType) throw new NotFoundException(`bodyType with ID ${id} not found`);
    return bodyType;
  }

  async updateBodyType(dto: { id: string } & UpdateBodyTypeDto) {
    const existing = await this.prisma.motorBodyType.findUnique({ where: { id: dto.id } });
    if (!existing) throw new NotFoundException(`BodyStyle with ID ${dto.id} not found`);
    return this.prisma.motorBodyType.update({
      where: { id: dto.id },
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


  async deleteBodyType(id: string) {
    const existing = await this.prisma.motorBodyType.findUnique({ where: { id } });
    if (!existing) {
      throw new RpcException(`BodyType with ID ${id} not found`);
    }
    if (existing.deleted) {
      throw new RpcException(`BodyType with ID ${id} is already deleted`);
    }
    await this.prisma.motorBodyType.update({
      where: { id },
      data: { deleted: true },
    });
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
      data: { ...dto, iplBankId: undefined },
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
    await this.prisma.generalBank.delete({ where: { id: existing.id } });
    return {};
  }


  async createBranchWithAddress(dto: CreateBranchWithAddressDto) {
    console.log('dtoooooooooooooo', dto)
    try {
      return this.prisma.$transaction(async (tx) => {

        const bankExists = await tx.generalBank.findUnique({
          where: { id: dto.branch.bankId },
        });
        if (!bankExists) {
          throw new RpcException({
            code: 3,
            message: `Bank with id ${dto.branch.bankId} does not exist`,
          });
        }

        const pinCodeExists = await tx.generalPinCode.findUnique({ where: { id: dto.address.pinCodeId } });
        if (!pinCodeExists) {
          throw new RpcException({ code: 3, message: `PinCode with id ${dto.address.pinCodeId} does not exist` });
        }
        const isCityExists = await tx.generalCity.findUnique({ where: { id: dto.address.cityId } });
        if (!isCityExists) {
          throw new RpcException({ code: 3, message: `city with id ${dto.address.cityId} does not exist` });
        }
        const isDistrictExists = await tx.generalDistrict.findUnique({ where: { id: dto.address.districtId } });
        if (!isDistrictExists) {
          throw new RpcException({ code: 3, message: `district with id ${dto.address.districtId} does not exist` });
        }

        const isStateExists = await tx.generalState.findUnique({ where: { id: dto.address.stateId } });
        if (!isStateExists) {
          throw new RpcException({ code: 3, message: `state with id ${dto.address.stateId} does not exist` });
        }
        const isCountryExists = await tx.generalCountry.findUnique({ where: { id: dto.address.countryId } });
        if (!isCountryExists) {
          throw new RpcException({ code: 3, message: `country with id ${dto.address.countryId} does not exist` });
        }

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
        let entityTypeId = "1"
        const entityTypeExists = await tx.generalEntityType.findUnique({
          where: { id: entityTypeId },
        });
        if (!entityTypeExists) {
          throw new RpcException({
            code: 3, message: `EntityType with id ${entityTypeId} does not exist`,
          });
        }
        await tx.generalAddressMapping.create({
          data: {
            addressId: address.id,
            entityId: branch.id,
            entityTypeId: "1",
            createdBy: dto.branch.createdBy,
          },
        });

        return { branch, address };
      });
    } catch (error) {
      console.log('Prisma error:', error);
      throw handlePrismaError(error, 'Branch creation');
    }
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
    try {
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
    } catch (error) {
      handlePrismaError(error, 'Branch');
    }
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
