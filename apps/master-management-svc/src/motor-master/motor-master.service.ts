import {  Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBodyStyleDto, UpdateBodyStyleDto } from './dtos/motor-body-style.dto';
import { CreateBodyTypeDto } from './dtos/motor-body-type.dto';
import { CreateInsurerDto, UpdateInsurerDto } from './dtos/insurer-master.dto';
import { CreateGeneralBankDto, UpdateGeneralBankDto } from './dtos/general-bank.dto';
import { CreateBranchWithAddressDto, UpdateBranchWithAddressDto } from './dtos/branch-address-map.dto';

@Injectable()
export class MotorMasterService {
  constructor(
    private readonly prisma: PrismaService
  ) { }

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
