import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js/build/src';
import { CreateInsurerPincodeDto, UpdateInsurerPincodeDto } from './dto/insurer-pincode.dto';

@Injectable()
export class InsurerPincodeService {
  constructor(
      private readonly prisma: PrismaService
       ) { }

         async createInsurerPincode(dto: CreateInsurerPincodeDto) {
    try {
      return await this.prisma.insurerPinCode.create({
        data: {
          cityId: dto.cityId,
          iplPincodeId:dto.iplPincodeId ,      
          iplInsurerId:dto.iplInsurerId,
          insurerCityId: dto.insurerCityId,
          districtId: dto.districtId,
          insurerDistrictId: dto.insurerDistrictId,
          stateId: dto.stateId,
          insurerStateId: dto.insurerStateId,
          countryId: dto.countryId,
          insurerCountryId: dto.insurerCountryId,
          pinCode: dto.pinCode, 
          active: dto.active ?? true,
        },
      });
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Duplicate pincode entry.`,
        });
      }

      if (error.code === 'P2003') {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `Referenced entity does not exist. Check cityId, districtId, stateId, and countryId.`,
        });
      }

      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || 'Internal server error',
      });
    }
  }

 

  async getPincode(id: string) {
    const pincode = await this.prisma.insurerPinCode.findUnique({
      where: { id }, 
      include: { city: true, district: true, state: true, country: true },
    });

    if (!pincode || pincode.deleted) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Pincode with ID ${id} not found`,
      });
    }

    return pincode;
  }

  async listPincode(page = 1, limit = 10) {
  const skip = (page - 1) * limit;

  const [items, totalItems] = await Promise.all([
    this.prisma.insurerPinCode.findMany({
      skip,
      take: limit,
      where: { deleted: false },
      include: {
        city: true,
        district: true,
        state: true,
        country: true,
      },
    }),
    this.prisma.insurerPinCode.count({ where: { deleted: false } }),
  ]);

  return {
    items,
    totalItems,
    page,
    limit,
  };
}


  async updatePincode(id: string, dto: UpdateInsurerPincodeDto) {
    const existing = await this.prisma.insurerPinCode.findUnique({ where: { id } });

    if (!existing || existing.deleted) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Pincode with ID ${id} not found`,
      });
    }

    // Check for duplicate pincode
    if (dto.pinCode && dto.pinCode !== existing.pinCode) {
      const duplicate = await this.prisma.insurerPinCode.findFirst({
        where: { pinCode: dto.pinCode, deleted: false, NOT: { id } },
      });

      if (duplicate) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Pincode "${dto.pinCode}" already exists`,
        });
      }
    }

    return this.prisma.insurerPinCode.update({
      where: { id },
      data: { ...dto },
    });
  }

  async deletePincode(id: string) {
    const existing = await this.prisma.insurerPinCode.findUnique({ where: { id } });

    if (!existing || existing.deleted) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Pincode with ID ${id} not found`,
      });
    }

    await this.prisma.insurerPinCode.update({
      where: { id },
      data: { deleted: true, active: false },
    });

    return { message: `Pincode with ID ${id} deleted successfully` };
  }
}