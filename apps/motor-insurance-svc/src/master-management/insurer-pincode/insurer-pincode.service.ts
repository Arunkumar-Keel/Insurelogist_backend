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
  ) {}

  async createInsurerPincode(dto: CreateInsurerPincodeDto) {
    try {
      await this.insurerValidationService.verifyInsurer(dto.gInsurerId);

      return await this.prisma.insurerPinCode.create({
        data: {
          gInsurerId: dto.gInsurerId,
          gPincodeId: dto.gPincodeId,
          code: dto.code,
          pinCode: dto.pinCode,
          iCityId: dto.iCityId,
          isActive: dto.isActive ?? true,
          isDeleted: dto.isDeleted ?? false,
        },
      });
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: 'Duplicate pincode entry.',
        });
      }

      if (error.code === 'P2003') {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: 'Referenced entity not found. Check city and insurer references.',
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
      include: { city: true },
    });

    if (!pincode || pincode.isDeleted) {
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
    sortBy: string = 'code',
    sortOrder: 'asc' | 'desc' = 'asc',
    searchTerm?: string,
    dropdown = false,
  ) {
    const { where, orderBy, take, skip, select } = buildQueryOptions({
      entityName: 'insurerPinCode',
      filters,
      sortBy,
      sortOrder,
      searchTerm,
      page,
      limit,
      dropdown,
    });

    let items: any[];
    let total: number;

    if (dropdown) {
      items = await this.prisma.insurerPinCode.findMany({
        where,
        orderBy,
        take,
        skip,
        select,
      });
      total = items.length;
    } else {
      [items, total] = await this.prisma.$transaction([
        this.prisma.insurerPinCode.findMany({
          where,
          orderBy,
          take,
          skip,
          include: { city: true },
        }),
        this.prisma.insurerPinCode.count({ where }),
      ]);
    }

    return {
      items,
      total,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      limit,
    };
  }

  async updatePincode(id: string, dto: UpdateInsurerPincodeDto) {
    const existing = await this.prisma.insurerPinCode.findUnique({ where: { id } });

    if (!existing || existing.isDeleted) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Pincode with ID ${id} not found`,
      });
    }

    if (dto.pinCode && dto.pinCode !== existing.pinCode) {
      const duplicate = await this.prisma.insurerPinCode.findFirst({
        where: { pinCode: dto.pinCode, isDeleted: false, NOT: { id } },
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
      data: dto,
    });
  }

  async deletePincode(ids: string[] | string) {
    const idArray = Array.isArray(ids) ? ids : [ids];

    const existing = await this.prisma.insurerPinCode.findMany({
      where: { id: { in: idArray }, isDeleted: false },
    });

    const foundIds = existing.map((x) => x.id);
    const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

    if (notFoundIds.length > 0) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Pincode with IDs ${notFoundIds.join(', ')} not found or already deleted`,
      });
    }

    await this.prisma.insurerPinCode.updateMany({
      where: { id: { in: idArray } },
      data: { isDeleted: true, isActive: false },
    });
  }
}
