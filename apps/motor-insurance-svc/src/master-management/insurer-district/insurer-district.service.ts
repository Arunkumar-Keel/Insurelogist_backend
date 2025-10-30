import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerDistrictDto, UpdateInsurerDistrictDto } from './dto/insurer-district.dto';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js/build/src';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { DynamicGrpcValidationService } from '../../../../../libs/grpc/dynamic-grpc-validation.service';

@Injectable()
export class InsurerDistrictService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
  ) {}

  /**
   * Helper method to enrich district data with gRPC names
   */
  private async enrichDistrictWithNames(district: any) {
    try {
      const [insurer, generalDistrict] = await Promise.all([
        this.grpcValidator.verify(
          'masters',
          'GetInsurer',
          { id: district.gInsurerId },
          'insurer master',
          { returnData: true }
        ).catch(() => null),
        this.grpcValidator.verify(
          'masters',
          'GetGeneralDistrict',
          { id: district.gDistrictId },
          'general district',
          { returnData: true }
        ).catch(() => null),
      ]);

      return {
        ...district,
        gInsurerName: insurer?.name || insurer?.insurerName || null,
        gDistrictName: generalDistrict?.name || generalDistrict?.districtName || null,
      };
    } catch (error) {
      console.error('Error enriching district data:', error);
      return {
        ...district,
        gInsurerName: null,
        gDistrictName: null,
      };
    }
  }

  async createDistrict(dto: CreateInsurerDistrictDto) {
    try {
      const insurer = await this.grpcValidator.verify(
        'masters',
        'GetInsurer',
        { id: dto.gInsurerId },
        'insurer master',
        { returnData: true }
      );
      console.log('insurerrr', insurer);

      const district = await this.grpcValidator.verify(
        'masters',
        'GetGeneralDistrict',
        { id: dto.gDistrictId },
        'general district',
        { returnData: true }
      );
      console.log('district', district);

      const isInsurerStateExists = await this.prisma.insurerState.findFirst({
        where :{
          id : dto.iStateId
        }
      })
       if (!isInsurerStateExists) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `insurer state do not exists`,
        });
      }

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

      const createdDistrict = await this.prisma.insurerDistrict.create({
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

      return {
        ...createdDistrict,
        gInsurerName: insurer?.name || insurer?.insurerName || null,
        gDistrictName: district?.name || district?.districtName || null,
      };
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
    
    if (!district) {
      throw new NotFoundException(`District with ID ${id} not found`);
    }

    // Enrich with gRPC names
    return await this.enrichDistrictWithNames(district);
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

    // Enrich all items with gRPC names
    const enrichedItems = await Promise.all(
      items.map(item => this.enrichDistrictWithNames(item))
    );

    return {
      items: enrichedItems,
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

      if (dto.gInsurerId) {
        await this.grpcValidator.verify(
          'masters',
          'GetInsurer',
          { id: dto.gInsurerId },
          'insurer master',
        );
      }

      if (dto.gDistrictId) {
        await this.grpcValidator.verify(
          'masters',
          'GetGeneralDistrict',
          { id: dto.gDistrictId },
          'general district',
        );
      }

        const isInsurerStateExists = await this.prisma.insurerState.findFirst({
        where :{
          id : dto.iStateId
        }
      })
       if (!isInsurerStateExists) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `insurer state do not exists`,
        });
      }

      const updatedDistrict = await this.prisma.insurerDistrict.update({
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

      return await this.enrichDistrictWithNames(updatedDistrict);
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

    return {
      deletedCount: existing.length,
      deletedIds: validIds,
    };
  }
}