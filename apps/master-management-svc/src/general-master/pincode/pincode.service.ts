import { Injectable } from '@nestjs/common';
import { CreateGeneralPincodeDto, SearchGeneralPincodeDto, UpdateGeneralPincodeDto } from './dto/pincode.dto';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class PincodeService {
  constructor(
    private readonly prisma: PrismaService
  ) { }

  async createGeneralPincode(dto: CreateGeneralPincodeDto) {
  try {
    // Fetch IPL IDs from related entities
    const [city, district, state, country] = await Promise.all([
      this.prisma.generalCity.findUnique({ where: { id: dto.cityId } }),
      this.prisma.generalDistrict.findUnique({ where: { id: dto.districtId } }),
      this.prisma.generalState.findUnique({ where: { id: dto.stateId } }),
      this.prisma.generalCountry.findUnique({ where: { id: dto.countryId } }),
    ]);

    if (!city || !district || !state || !country) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `One of the referenced entities (city, district, state, country) does not exist.`,
      });
    }

    return await this.prisma.generalPinCode.create({
      data: {
        cityId: dto.cityId,
        iplCityId: city.iplCityId,
        districtId: dto.districtId,
        iplDistrictId: district.iplDistrictId,
        stateId: dto.stateId,
        iplStateId: state.iplStateId,
        countryId: dto.countryId,
        iplCountryId: country.iplCountryId,
        code: dto.code,
        active: dto.active ?? true,
      },
    });
  } catch (error: any) {
    if (error.code === "P2002") {
      const target = Array.isArray(error.meta?.target)
        ? (error.meta?.target as string[]).join(", ")
        : "field";

      throw new RpcException({
        code: status.ALREADY_EXISTS,
        message: `GeneralPincode with this ${target} already exists`,
      });
    }

    if (error.code === "P2003") {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Referenced entity does not exist. Please check cityId, districtId, stateId, and countryId.`,
      });
    }

    throw new RpcException({
      code: status.INTERNAL,
      message: error.message || "Internal server error",
    });
  }
}


  async listPincodeAll() {
    const pincodes = await this.prisma.generalPinCode.findMany({
      where: { deleted: false },
      include: {
        city: true,
        district: true,
        state: true,
        country: true,
      },
    });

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
      where: { id, deleted: false },
      include: { city: true, district: true, state: true, country: true },
    });

    if (!pincode) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Pincode with ID ${id} not found`,
      });
    }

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
     page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [items, totalItems] = await Promise.all([
      this.prisma.generalPinCode.findMany({
        skip,
        take: limit,
        where: { deleted: false },
      }),
      this.prisma.generalPinCode.count({ where: { deleted: false } }),
    ]);

    return { items, totalItems };
  }
  async updatePincode(id: string, dto: UpdateGeneralPincodeDto) {
    const existing = await this.prisma.generalPinCode.findUnique({
      where: { id, deleted: false },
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
      where: { id, deleted: false },
    });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Pincode with ID ${id} not found`,
      });
    }

    // Soft delete instead of hard delete
    await this.prisma.generalPinCode.update({
      where: { id },
      data: { deleted: true },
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
        include: { city: true, district: true, state: true, country: true },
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
      totalPages: Math.ceil(total / limit),
    };
  }
}