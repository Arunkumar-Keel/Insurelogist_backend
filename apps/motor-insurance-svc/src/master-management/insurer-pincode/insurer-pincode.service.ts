import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js/build/src';
import { CreateInsurerPincodeDto, UpdateInsurerPincodeDto } from './dto/insurer-pincode.dto';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { InsurerValidationService } from '@app/shared/validation';

@Injectable()
export class InsurerPincodeService {
  constructor(
      private readonly prisma: PrismaService,
          private readonly insurerValidationService: InsurerValidationService,
      
       ) { }
onModuleInit() {
  }
         async createInsurerPincode(dto: CreateInsurerPincodeDto) {
    try {
            await this.insurerValidationService.verifyInsurer(dto.iplInsurerId);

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

 async listPincode(
  page: number = 1,
  limit: number = 10,
  filters: Record<string, any> = {},
  sortBy: string = "code",
  sortOrder: "asc" | "desc" = "asc",
  searchTerm?: string,
  dropdown: boolean = false
) {
  const parsedPage = page && page > 0 ? Number(page) : 1;
  const parsedLimit = limit && limit > 0 ? Number(limit) : 10;

  // Use buildQueryOptions function
  const { where, orderBy, take, skip, select } = buildQueryOptions({
    entityName: 'insurerPincode',
    filters,
    sortBy,
    sortOrder,
    searchTerm,
    page: parsedPage,
    limit: parsedLimit,
    dropdown,
  });

  let items: any[];
  let total: number;

  if (dropdown) {
    // For dropdown mode
    items = await this.prisma.insurerPinCode.findMany({
      where,
      orderBy,
      take,
      skip,
      select,
    });
    total = items.length;
  } else {
    // For paginated mode
    [items, total] = await this.prisma.$transaction([
      this.prisma.insurerPinCode.findMany({
        where,
        orderBy,
        take,
        skip,
        include: {
          city: true,
          district: true,
          state: true,
          country: true,
        },
      }),
      this.prisma.insurerPinCode.count({ where }),
    ]);
  }

  // Transform response for both modes
  const responseItems = items.map((pincode) => {
    if (dropdown) return pincode;

    return {
      id: pincode.id,
      pinCode: pincode.pinCode,
      cityId: pincode.cityId,
      districtId: pincode.districtId,
      stateId: pincode.stateId,
      countryId: pincode.countryId,
      iplPincodeId: pincode.iplPincodeId,
      iplCityId: pincode.iplCityId,
      iplDistrictId: pincode.iplDistrictId,
      iplStateId: pincode.iplStateId,
      iplCountryId: pincode.iplCountryId,
      active: pincode.active,
      deleted: pincode.deleted,
      createdBy: pincode.createdBy,
      updatedBy: pincode.updatedBy,
      createdAt: pincode.createdAt,
      updatedAt: pincode.updatedAt,
      city: pincode.city ? {
        id: pincode.city.id,
        name: pincode.city.name,
        displayName: pincode.city.displayName,
      } : null,
      district: pincode.district ? {
        id: pincode.district.id,
        name: pincode.district.name,
        displayName: pincode.district.displayName,
      } : null,
      state: pincode.state ? {
        id: pincode.state.id,
        name: pincode.state.name,
        displayName: pincode.state.displayName,
      } : null,
      country: pincode.country ? {
        id: pincode.country.id,
        name: pincode.country.name,
        displayName: pincode.country.displayName,
      } : null,
    };
  });

  return {
    items: responseItems,
    total,
    currentPage: parsedPage,
    totalPages: Math.ceil(total / parsedLimit),
    limit: parsedLimit,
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

  async deletePincode(ids: string[] | string) {
     const idArray = Array.isArray(ids) ? ids : [ids];

    const existing = await this.prisma.insurerPinCode.findMany({
    where: { 
      id: { in: idArray },
      deleted: false,
    },
  });

    const foundIds = existing.map(pincode => pincode.id);
  const notFoundIds = idArray.filter(id => !foundIds.includes(id));

  if (notFoundIds.length > 0) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `Pincode with IDs ${notFoundIds.join(', ')} not found or already deleted`,
    });
  }
  await this.prisma.insurerPinCode.updateMany({
    where: { id: { in: idArray } },
    data: { deleted: true },
  });

 
  }

}