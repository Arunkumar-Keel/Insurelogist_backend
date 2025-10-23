import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerDistrictDto, UpdateInsurerDistrictDto } from './dto/insurer-district.dto';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js/build/src';
import { InsurerValidationService } from '@app/shared/validation';
import { buildQueryOptions } from '@app/shared/utils/query-utils';

@Injectable()
export class InsurerDistrictService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly insurerValidationService: InsurerValidationService
  ) {}

  async createDistrict(dto: CreateInsurerDistrictDto) {
    try {
      await this.insurerValidationService.verifyInsurer(dto.gInsurerId);
      await this.insurerValidationService.verifyDistrict(dto.gDistrictId);

      const existingDistrict = await this.prisma.insurerDistrict.findFirst({
        where: {
          iStateId: dto.iStateId,
          isDeleted: false,
          name: dto.name,
        },
      });

      if (existingDistrict) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `District "${dto.name}" already exists in this state`,
        });
      }

      return await this.prisma.insurerDistrict.create({
        data: {
          gInsurerId: dto.gInsurerId,
          gDistrictId: dto.gDistrictId,
          code: dto.code,
          name: dto.name,
          iStateId: dto.iStateId,
          isActive: dto.isActive ?? true,
          isDeleted: dto.isDeleted ?? false,
          createdBy: dto.createdBy || null,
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

  async getDistrict(id: string) {
    const district = await this.prisma.insurerDistrict.findUnique({
      where: { id },
    });
    if (!district) throw new NotFoundException(`District with ID ${id} not found`);
    return district;
  }

  async listDistricts(
    page = 1,
    limit = 10,
    iStateId?: string,
    gInsurerId?: string,
    filters: Record<string, any> = {},
    sortBy = 'name',
    sortOrder: 'asc' | 'desc' = 'asc',
    searchTerm?: string,
    dropdown = false
  ) {
    const parsedPage = Number(page);
    const parsedLimit = Number(limit);

    const allFilters = { ...filters, iStateId, gInsurerId };

    const { where, orderBy, take, skip, select } = buildQueryOptions({
      entityName: 'insurerDistrict',
      filters: allFilters,
      sortBy,
      sortOrder,
      searchTerm,
      page: parsedPage,
      limit: parsedLimit,
      dropdown,
    });

    const [items, total] = await this.prisma.$transaction([
      this.prisma.insurerDistrict.findMany({
        where,
        orderBy,
        take,
        skip,
        select: dropdown ? select : undefined,
      }),
      this.prisma.insurerDistrict.count({ where }),
    ]);

    return {
      items,
      total,
      currentPage: parsedPage,
      totalPages: Math.ceil(total / parsedLimit),
      limit: parsedLimit,
    };
  }

  async updateDistrict(id: string, dto: UpdateInsurerDistrictDto) {
    try {
      const existing = await this.prisma.insurerDistrict.findUnique({ where: { id } });
      if (!existing) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `District with ID ${id} not found`,
        });
      }

      return await this.prisma.insurerDistrict.update({
        where: { id },
        data: {
          ...(dto.gInsurerId && { gInsurerId: dto.gInsurerId }),
          ...(dto.gDistrictId && { gDistrictId: dto.gDistrictId }),
          ...(dto.code && { code: dto.code }),
          ...(dto.name && { name: dto.name }),
          ...(dto.iStateId && { iStateId: dto.iStateId }),
          ...(dto.isActive !== undefined && { isActive: dto.isActive }),
          ...(dto.isDeleted !== undefined && { isDeleted: dto.isDeleted }),
          ...(dto.updatedBy && { updatedBy: dto.updatedBy }),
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

  async deleteDistrict(ids: string[] | string) {
    const idArray = Array.isArray(ids) ? ids : [ids];
    const validIds = idArray.filter((id) => id && id.trim() !== '');

    if (!validIds.length) {
      throw new RpcException({
        code: status.INVALID_ARGUMENT,
        message: 'No valid IDs provided for deletion',
      });
    }

    const existing = await this.prisma.insurerDistrict.findMany({
      where: { id: { in: validIds }, isDeleted: false },
    });

    if (!existing.length) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: 'No valid districts found or already deleted',
      });
    }

    await this.prisma.insurerDistrict.updateMany({
      where: { id: { in: validIds } },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
      },
    });
  }
}
