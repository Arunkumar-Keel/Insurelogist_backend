import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerCoverageDto,UpdateInsurerCoverageDto } from './dto/insurer-coverage.dto';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js/build/src';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import { InsurerValidationService } from '@app/shared/validation';

@Injectable()
export class InsurerCoverageService {
  constructor(private readonly prisma: PrismaService,
       private readonly insurerValidationService: InsurerValidationService,
    
  ) {}

  async createInsurerCoverage(dto: CreateInsurerCoverageDto) {
    try {
      await this.insurerValidationService.verifyInsurer(dto.iplInsurerId);
      const existing = await this.prisma.insurerCoverage.findFirst({
        where: {
          deleted: false,
          name: dto.name,
          iplInsurerId: dto.iplInsurerId,
          iplCoverageId: dto.iplCoverageId,
        },
      });

      if (existing) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Coverage "${dto.name}" already exists for this insurer.`,
        });
      }

      // Transactional create
      const coverage = await this.prisma.$transaction(async (tx) => {
        const newCoverage = await tx.insurerCoverage.create({
          data: {
            iplInsurerId: dto.iplInsurerId,
            iplCoverageId: dto.iplCoverageId,
            internalCoverageTypeId: dto.internalCoverageTypeId,
            iplCoverageTypeId: dto.iplCoverageTypeId,
            name: dto.name,
            insCoverageId: dto.insCoverageId,
            active: dto.active ?? true,
          },
        });

        await tx.insurerCoverageMap.create({
          data: {
            insurerCoverageId: newCoverage.id,
            internalProductId: dto.internalProductId,
            iplProductId: dto.iplProductId,
            internalPolicyTypeId: dto.internalPolicyTypeId,
            iplPolicyTypeId: dto.iplPolicyTypeId ?? '',
          },
        });

        return newCoverage;
      });

      return coverage;
    } catch (error: any) {
      if (error.code === 'P2002') {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Coverage with name "${dto.name}" already exists.`,
        });
      }

      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || 'Failed to create insurer coverage',
      });
    }
  }

 async getInsurerCoverage(id: string) {
  const coverage = await this.prisma.insurerCoverage.findUnique({
    where: { id },
    include: {
      mappings: {  // ✅ Include the relation
        select: {
          id: true,
          internalProductId: true,
          iplProductId: true,
          internalPolicyTypeId: true,
          iplPolicyTypeId: true,
        },
      },
    },
  });

  if (!coverage || coverage.deleted) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `Coverage with ID ${id} not found`,
    });
  }

  return {
    id: coverage.id,
    iplCoverageId: coverage.iplCoverageId,
    name: coverage.name,
    active: coverage.active,
    createdBy: coverage.createdBy,
    updatedBy: coverage.updatedBy,
    createdAt: coverage.createdAt,
    updatedAt: coverage.updatedAt,
    iplCoverageTypeId: coverage.iplCoverageTypeId,
    coverageMap:
      coverage.mappings?.map((map) => ({
        id: map.id,
        internalProductId: map.internalProductId,
        iplProductId: map.iplProductId,
        internalPolicyTypeId: map.internalPolicyTypeId,
        iplPolicyTypeId: map.iplPolicyTypeId,
      })) ?? [],
  };
}


 async listInsurerCoverage(
  page?: number,
  limit?: number,
  filters: Record<string, any> = {},
  sortBy: string = 'name',
  sortOrder: 'asc' | 'desc' = 'asc',
  searchTerm?: string,
  dropdown = false,
) {
  const { mandatory, ...prismaFilters } = filters;

  if (dropdown) {
    const { where, orderBy, select } = buildQueryOptions({
      entityName: 'insurercoverage',
      filters: prismaFilters,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
    });

    const items = await this.prisma.insurerCoverage.findMany({
      where,
      orderBy,
      select: {
        ...select,
        mappings: { 
          select: {
            id: true,
            internalProductId: true,
            iplProductId: true,
            internalPolicyTypeId: true,
            iplPolicyTypeId: true,
          },
        },
      },
    });

    return {
      items,
      total: items.length,
      currentPage: 0,
      totalPages: 0,
      limit: 0,
    };
  }

  const parsedPage = page && page > 0 ? Number(page) : 1;
  const parsedLimit = limit && limit > 0 ? Number(limit) : 10;
  const skip = (parsedPage - 1) * parsedLimit;

  const { where } = buildQueryOptions({
    entityName: 'coverage',
    filters: prismaFilters,
    sortBy,
    sortOrder,
    searchTerm,
  });

  const [coverages, total] = await Promise.all([
    this.prisma.insurerCoverage.findMany({
      where,
      skip,
      take: parsedLimit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        mappings: { 
          select: {
            id: true,
            internalProductId: true,
            iplProductId: true,
            internalPolicyTypeId: true,
            iplPolicyTypeId: true,
          },
        },
      },
    }),
    this.prisma.insurerCoverage.count({ where }),
  ]);

  const items = coverages.map((coverage) => ({
    id: coverage.id,
    iplCoverageId: coverage.iplCoverageId,
    name: coverage.name,
    active: coverage.active,
    createdBy: coverage.createdBy,
    updatedBy: coverage.updatedBy,
    createdAt: coverage.createdAt,
    updatedAt: coverage.updatedAt,
    iplCoverageTypeId: coverage.iplCoverageTypeId,
    coverageMap:
      coverage.mappings?.map((map) => ({
        id: map.id,
        internalProductId: map.internalProductId,
        iplProductId: map.iplProductId,
        internalPolicyTypeId: map.internalPolicyTypeId,
        iplPolicyTypeId: map.iplPolicyTypeId,
      })) ?? [],
  }));

  return {
    items,
    total,
    currentPage: parsedPage,
    totalPages: Math.ceil(total / parsedLimit),
    limit: parsedLimit,
  };
}




  async updateInsurerCoverage(id: string, dto: UpdateInsurerCoverageDto) {
    const existing = await this.prisma.insurerCoverage.findUnique({
      where: { id },
    });

    if (!existing || existing.deleted) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Coverage with ID ${id} not found`,
      });
    }

    if (dto.name && dto.name !== existing.name) {
      const duplicate = await this.prisma.insurerCoverage.findFirst({
        where: {
          name: dto.name,
          deleted: false,
          NOT: { id },
        },
      });

      if (duplicate) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Coverage with name "${dto.name}" already exists`,
        });
      }
    }

    return this.prisma.insurerCoverage.update({
      where: { id },
      data: {
        name: dto.name ?? existing.name,
        active: dto.active ?? existing.active,
        updatedAt: new Date(),
      },
    });
  }

  async deleteInsurerCoverage(ids: string[] | string) {
    const idArray = Array.isArray(ids) ? ids : [ids];

    const existing = await this.prisma.insurerCoverage.findMany({
      where: { id: { in: idArray }, deleted: false },
    });

    const foundIds = existing.map((c) => c.id);
    const notFound = idArray.filter((id) => !foundIds.includes(id));

    if (notFound.length > 0) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Coverage with IDs ${notFound.join(', ')} not found or already deleted`,
      });
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const coverageUpdate = await tx.insurerCoverage.updateMany({
        where: { id: { in: foundIds } },
        data: { deleted: true },
      });

      const mappingDelete = await tx.insurerCoverageMap.deleteMany({
        where: { insurerCoverageId: { in: foundIds } },
      });

      return {
        coverageDeleted: coverageUpdate.count,
        mappingDeleted: mappingDelete.count,
      };
    });

    return {
      message: 'Deleted successfully',
      deletedCoverages: result.coverageDeleted,
      deletedMappings: result.mappingDeleted,
    };
  }
}
