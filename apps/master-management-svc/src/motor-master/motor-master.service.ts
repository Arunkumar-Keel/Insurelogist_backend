import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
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
import { checkExistence } from '../config/common/utils/prisma-utils';

@Injectable()
export class MotorMasterService {
  constructor(
    private readonly prisma: PrismaService
  ) { }

  // ---------------- BODY STYLE ----------------

  async createBodyStyle(dto: CreateBodyStyleDto) {
    try {
      const bodyType = await this.prisma.motorBodyType.findUnique({
        where: { id: dto.motorBodyTypeId },
      });

      if (!bodyType) {
        throw new RpcException(`Invalid 'iplBodyTypeId': ${dto.motorBodyTypeId}. Related MotorBodyType not found.`);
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
          iplBodyTypeId: bodyType.iplBodyTypeId,
          motorBodyTypeId: dto.motorBodyTypeId,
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
        where: {
          id, active: true,
          deleted: false
        },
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





  // ---------------- insurer master ----------------
  async createInsurerMaster(dto: CreateInsurerDto) {

    const iplIdFormat = await generateIplId({
      prefixSource: dto.companyName,
      model: this.prisma.generalInsurer,
      fieldName: 'iplInsurerId',
    });
    const existingInsurer = await this.prisma.generalInsurer.findUnique({
      where: { iplInsurerId: iplIdFormat },
    });

    if (existingInsurer) {
      throw new RpcException(`Insurer with IPL ID ${iplIdFormat} already exists`);
    }

    console.log('iplIdFormat', iplIdFormat);

    return this.prisma.generalInsurer.create({
      data: {
        iplInsurerId: iplIdFormat,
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

  async getInsurerMaster(id: string) {
    const insurer = await this.prisma.generalInsurer.findUnique({ where: { id } });
    if (!insurer) throw new RpcException(`insurer master with ID ${id} not found`);
    return insurer;
  }
async getInsurerByIplId(iplInsurerId: string) {
  const insurer = await this.prisma.generalInsurer.findFirst({ 
    where: { iplInsurerId } 
  });
  if (!insurer) throw new RpcException(`Insurer with IPL ID ${iplInsurerId} not found`);
  return insurer;
}
  async updateInsurerMaster(dto: { id: string } & UpdateInsurerDto) {
    const existing = await this.prisma.generalInsurer.findUnique({ where: { id: dto.id } });
    if (!existing) throw new NotFoundException(`insurer master with ID ${dto.id} not found`);
    return this.prisma.generalInsurer.update({
      where: { id: dto.id },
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

  async deleteInsurerMaster(id: string) {
    const existing = await this.prisma.generalInsurer.findUnique({ where: { id } });
    if (!existing) {
      throw new RpcException(`insurer master ID ${id} not found`);
    }
    if (existing.deleted) {
      throw new RpcException(`insurer master with ID ${id} is already deleted`);
    }
    await this.prisma.generalInsurer.update({
      where: { id },
      data: { deleted: true },
    });
    return {};
  }

  // ---------------- General Bank ----------------
  async createGeneralBank(dto: CreateGeneralBankDto) {

    const existingBank = await this.prisma.generalBank.findUnique({
      where: { name: dto.name },
    });

    if (existingBank) {
      throw new RpcException(`Bank with name "${dto.name}" already exists`);
    }
    const iplIdFormat = await generateIplId({
      prefixSource: dto.name,
      model: this.prisma.generalBank,
      fieldName: 'iplIdFormat',
    });
    return this.prisma.generalBank.create({
      data: {
        iplBankId: iplIdFormat,
        name: dto.name,
        active: dto.active ?? true,
        createdBy: 'user001',
      },
    });
  }

  async getGeneralBank(id: string) {
    const generalBank = await this.prisma.generalBank.findFirst({ where: { id } });
    if (!generalBank) throw new NotFoundException(`generalBank with ID ${id} not found`);
    return generalBank;
  }

  async updateBank(dto: { id: string } & UpdateGeneralBankDto) {
    const existing = await this.prisma.generalBank.findFirst({
      where: { id: dto.id },
    })
    if (!existing) throw new NotFoundException(`bank with ID ${dto.id} not found`);
    return this.prisma.generalBank.update({
      where: { id: existing.id },
      data: { ...dto, id: undefined },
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


  async deleteGeneralBank(id: string) {
    const existing = await this.prisma.generalBank.findUnique({ where: { id } });
    if (!existing) {
      throw new RpcException(`Bank with ID ${id} not found`);
    }
    if (existing.deleted) {
      throw new RpcException(`Bank with ID ${id} is already deleted`);
    }
    await this.prisma.generalBank.update({
      where: { id },
      data: { deleted: true },
    });
    return {};
  }


  async createBranchWithAddress(dto: CreateBranchWithAddressDto) {
    try {
      return await this.prisma.$transaction(async (tx) => {

        const bank = await checkExistence(tx.generalBank, dto.branch.bankId, 'Bank');
        const iplBankId = bank.iplBankId;

        await checkExistence(tx.generalPinCode, dto.address.pinCodeId, 'PinCode');
        await checkExistence(tx.generalCity, dto.address.cityId, 'City');
        await checkExistence(tx.generalDistrict, dto.address.districtId, 'District');
        await checkExistence(tx.generalState, dto.address.stateId, 'State');
        await checkExistence(tx.generalCountry, dto.address.countryId, 'Country');

        const iplIdFormat = await generateIplId({
          prefixSource: dto.branch.name,
          model: tx.generalBankBranch,
          fieldName: 'iplBankBranchId',
        });

        const branch = await tx.generalBankBranch.create({
          data: {
            iplBankBranchId: iplIdFormat,
            iplBankId,
            bankId: dto.branch.bankId,
            name: dto.branch.name,
            code: dto.branch.code,
            active: dto.branch.active ?? true,
            createdBy: 'user001',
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
            createdBy: 'user001',
          },
        });

        const entityTypeId = '1';
        await checkExistence(tx.generalEntityType, entityTypeId, 'EntityType');

        await tx.generalAddressMapping.create({
          data: {
            addressId: address.id,
            entityId: branch.id,
            entityTypeId,
            createdBy: 'user001',
          },
        });

        return { branch, address };
      });
    } catch (error) {
      console.log('Prisma error:', error);
      throw handlePrismaError(error, 'Branch creation');
    }
  }

  async getBranchWithAddress(id: string) {
    return this.prisma.$transaction(async (tx) => {
      const branch = await tx.generalBankBranch.findUnique({
        where: { id },
        include: {
          addresses: {
            where: { entityId: '1' },
            take: 1,
          },
        },
      });

      if (!branch) {
        throw new RpcException({
          code: 3,
          message: `Branch with id ${id} not found`,
        });
      }

      const findAdressByBranchId = await tx.generalAddressMapping.findFirst({
        where: { entityId: branch.id, deleted: false }
      });

      const mapping = findAdressByBranchId?.addressId;
      if (!mapping) {
        throw new RpcException({
          code: 3,
          message: `Address mapping for branch id ${mapping} not found`,
        });
      }

      const address = await tx.generalAddress.findUnique({
        where: { id: mapping },
      });

      if (!address) {
        throw new RpcException({
          code: 3,
          message: `Address with id ${mapping} not found`,
        });
      }
      return {
        branch: {
          branch: {
            id: branch.id,
            iplBankBranchId: branch.iplBankBranchId,
            iplBankId: branch.iplBankId,
            bankId: branch.bankId,
            name: branch.name,
            code: branch.code,
            active: branch.active,
            deleted: branch.deleted,
            createdBy: branch.createdBy,
            updatedBy: branch.updatedBy,
          },
          address: {
            addressLine1: address.addressLine1,
            addressLine2: address.addressLine2,
            landmark: address.landmark,
            pinCodeId: address.pinCodeId,
            cityId: address.cityId,
            districtId: address.districtId,
            stateId: address.stateId,
            countryId: address.countryId,
            latitude: address.latitude,
            longitude: address.longitude,
            createdBy: address.createdBy,
            updatedBy: address.updatedBy,
          },
        },
      };
    });
  }

  async updateBranch(dto: any) {
    try {
      console.log('dto received', dto);

      // Extract branch and address from branchWithAddress
      const { branch, address } = dto.branchWithAddress;

      if (!branch || !address) {
        throw new RpcException('branch or address is missing');
      }

      const branchId = branch.id;

      const existingBranch = await this.prisma.generalBankBranch.findFirst({
        where: { id: branchId, deleted: false },
      });

      if (!existingBranch) {
        throw new RpcException(`Branch with ID ${branchId} not found`);
      }

      const mapping = await this.prisma.generalAddressMapping.findFirst({
        where: {
          entityId: branchId,
          entityTypeId: '1',
          deleted: false,
        },
      });

      if (!mapping) {
        throw new RpcException(`No address mapping found for branch ID ${branchId}`);
      }

      await this.prisma.generalAddress.update({
        where: { id: mapping.addressId },
        data: {
          ...address,
        },
      });

      const updatedBranch = await this.prisma.generalBankBranch.update({
        where: { id: branchId },
        data: {
          ...branch,
          id: undefined, // prevent updating the PK
        },
        include: {
          addresses: {
            include: { address: true },
          },
        },
      });

      return updatedBranch;
    } catch (error) {
      handlePrismaError(error, 'Branch');
    }
  }




  async listBranch(page: number, limit: number) {
    const skip = (page - 1) * limit;

    const branches = await this.prisma.generalBankBranch.findMany({
      skip,
      take: limit,
      where: { deleted: false },
      include: {
        addresses: {
          where: { deleted: false },
          take: 1,
          include: {
            address: true,
          },
        },
      },
    });

    const totalItems = await this.prisma.generalBankBranch.count({
      where: { deleted: false },
    });

    const items = branches.map(branch => ({
      branch: {
        id: branch.id,
        iplBankBranchId: branch.iplBankBranchId,
        iplBankId: branch.iplBankId,
        bankId: branch.bankId,
        name: branch.name,
        code: branch.code,
        active: branch.active,
        deleted: branch.deleted,
        createdBy: branch.createdBy || '',
        updatedBy: branch.updatedBy || '',
      },
      address: branch.addresses[0]?.address
        ? {
          addressLine1: branch.addresses[0].address.addressLine1,
          addressLine2: branch.addresses[0].address.addressLine2 || '',
          landmark: branch.addresses[0].address.landmark || '',
          pinCodeId: branch.addresses[0].address.pinCodeId,
          cityId: branch.addresses[0].address.cityId,
          districtId: branch.addresses[0].address.districtId,
          stateId: branch.addresses[0].address.stateId,
          countryId: branch.addresses[0].address.countryId,
          latitude: branch.addresses[0].address.latitude || 0,
          longitude: branch.addresses[0].address.longitude || 0,
          createdBy: branch.addresses[0].address.createdBy || '',
          updatedBy: branch.addresses[0].address.updatedBy || '',
        }
        : null,
    }));


    return {
      items,
      totalItems,
      currentPage: page,
      totalPages: Math.ceil(totalItems / limit),
    };
  }


  async deleteBranch(id: string) {
    // 1️⃣ Check if the branch exists
    const existingBranch = await this.prisma.generalBankBranch.findUnique({
      where: { id },
    });
    if (!existingBranch) {
      throw new RpcException(`Branch with ID ${id} not found`);
    }
    if (existingBranch.deleted) {
      throw new RpcException(`Branch with ID ${id} is already deleted`);
    }

    // 2️⃣ Find the mapped address and include the actual address
    const mapping = await this.prisma.generalAddressMapping.findFirst({
      where: { entityId: id, deleted: false },
      include: { address: true },
    });

    // 3️⃣ Build transaction array
    const tx: any[] = [
      this.prisma.generalBankBranch.update({
        where: { id },
        data: { deleted: true },
      }),
    ];

    if (mapping) {
      tx.push(
        this.prisma.generalAddressMapping.update({
          where: { id: mapping.id },
          data: { deleted: true },
        })
      );

      if (mapping.address) {
        tx.push(
          this.prisma.generalAddress.update({
            where: { id: mapping.address.id },
            data: { deleted: true },
          })
        );
      }
    }

    // 4️⃣ Run transaction
    await this.prisma.$transaction(tx);

    return { message: `Branch, its mapping, and the address have been deleted.` };
  }

}
