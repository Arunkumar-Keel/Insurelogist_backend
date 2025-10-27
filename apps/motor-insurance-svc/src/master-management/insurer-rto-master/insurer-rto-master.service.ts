import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js/build/src';
import { CreateInsurerRtoDto, UpdateInsurerRtoDto } from './dto/insurer-rto-master.dto';

@Injectable()
export class InsurerRtoMasterService {
  constructor(private readonly prisma: PrismaService) { }

  async createRto(dto: CreateInsurerRtoDto) {
    try {
      const existing = await this.prisma.insurerRto.findFirst({
        where: {
          rtoCode: dto.rtoCode,
          iCityId: dto.iCityId,
          isDeleted: false,
        },
      });

      if (existing) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `RTO with code "${dto.rtoCode}" already exists in this city`,
        });
      }

      return await this.prisma.insurerRto.create({
        data: {
          gInsurerId: dto.gInsurerId,
          mRtoId: dto.mRtoId,
          code: dto.code,
          rtoCode: dto.rtoCode,
          rtoName: dto.rtoName,
          iRtoRegionId: dto.iRtoRegionId,
          iRtoZoneId: dto.iRtoZoneId,
          iCityId: dto.iCityId,
          isActive: dto.isActive ?? true,
          createdBy: dto.createdBy,
          createdAt: dto.createdAt ?? new Date(),
          updatedAt: dto.updatedAt ?? new Date(),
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

  async getRto(id: string) {
    const rto = await this.prisma.insurerRto.findUnique({ where: { id } });
    if (!rto) throw new NotFoundException(`RTO with ID ${id} not found`);
    return rto;
  }

  async listRto(filters: {
    page: number;
    limit: number;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    isActive?: boolean;
    deleted?: boolean;
    iCityId?: string,
    iRtoRegionId?: string,
    iRtoZoneId?: string,
    dropdown?: boolean;
  }) {
    const {
      page = 1,
      limit = 10,
      sortBy = 'rtoName',
      sortOrder = 'asc',
      searchTerm,
      iCityId,
      iRtoRegionId,
      iRtoZoneId,
      isActive,
      dropdown = false,
    } = filters;

    const skip = (page - 1) * limit;

    const allowedSortFields = ['createdAt', 'updatedAt'];
    const orderField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const orderDirection = sortOrder === 'asc' ? 'asc' : 'desc';

    const where: any = { isDeleted: false };

    if (isActive !== undefined) where.isActive = isActive;
    if (searchTerm) where.name = { contains: searchTerm, mode: 'insensitive' };
    if (iCityId) where.iCityId = iCityId;
    if (iRtoRegionId) where.iRtoRegionId = iRtoRegionId;
    if (iRtoZoneId) where.iRtoZoneId = iRtoZoneId;


    if (searchTerm) {
      where.OR = [
        { rtoName: { contains: searchTerm, mode: 'insensitive' } },
        { rtoCode: { contains: searchTerm, mode: 'insensitive' } },
      ];
    }

    const selectFields = dropdown
      ? {
        id: true,
        rtoName: true,
        rtoCode: true,
      }
      : {
        id: true,
        gInsurerId: true,
        mRtoId: true,
        code: true,
        rtoCode: true,
        rtoName: true,
        iRtoRegionId: true,
        iRtoZoneId: true,
        iCityId: true,
        isActive: true,
        isDeleted: true,
        createdBy: true,
        updatedBy: true,
        deletedBy: true,
        createdAt: true,
        updatedAt: true,
        deletedAt: true,
      };

    const [items, totalItems] = await Promise.all([
      this.prisma.insurerRto.findMany({
        skip,
        take: limit,
        where,
        orderBy: { [orderField]: orderDirection },
        select: selectFields,
      }),
      this.prisma.insurerRto.count({ where }),
    ]);

    return {
      items,
      totalItems,
      totalPages: Math.ceil(totalItems / limit),
      currentPage: page,
    };
  }

  async updateRto(id: string, dto: UpdateInsurerRtoDto) {
    const existing = await this.prisma.insurerRto.findUnique({ where: { id } });
    if (!existing)
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `RTO with ID ${id} not found`,
      });

    return this.prisma.insurerRto.update({
      where: { id },
      data: {
        ...dto,
        updatedAt: new Date(),
      },
    });
  }

  async deleteRtos(ids: string[], deletedBy?: string) {
    if (!ids?.length) {
      throw new RpcException({
        code: status.INVALID_ARGUMENT,
        message: 'No IDs provided for deletion',
      });
    }

    const result = await this.prisma.insurerRto.updateMany({
      where: { id: { in: ids } },
      data: {
        isDeleted: true,
        deletedBy,
        deletedAt: new Date(),
      },
    });

    return { count: result.count };
  }
}
