import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js/build/src';
import { buildQueryOptions } from '@app/shared/utils/query-utils';
import {
  CreateInsurerCoverageDto,
  UpdateInsurerCoverageDto,
} from './dto/insurer-coverage.dto';
import { InsurerValidationService } from '@app/shared/validation';

@Injectable()
export class InsurerCoverageService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly insurerValidationService: InsurerValidationService,
  ) {}

  async createInsurerCoverage(dto: CreateInsurerCoverageDto) {
    try {
      await this.insurerValidationService.verifyInsurer(dto.gInsurerId);

      const existing = await this.prisma.insurerCoverage.findFirst({
        where: {
          isDeleted: false,
          name: dto.name,
          gInsurerId: dto.gInsurerId,
          gCoverageId: dto.gCoverageId,
        },
      });

      if (existing) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Coverage "${dto.name}" already exists for this insurer.`,
        });
      }

      return await this.prisma.insurerCoverage.create({
        data: {
          gInsurerId: dto.gInsurerId,
          gCoverageId: dto.gCoverageId,
          gCoverageTypeId: dto.gCoverageTypeId,
          name: dto.name,
          code: dto.code,
          isActive: dto.isActive ?? true,
        },
      });
    } catch (error: any) {
      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || 'Failed to create insurer coverage',
      });
    }
  }

  async getInsurerCoverage(id: string) {
    const coverage = await this.prisma.insurerCoverage.findUnique({
      where: { id },
    });

    if (!coverage || coverage.isDeleted) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Coverage with ID ${id} not found`,
      });
    }

    return coverage;
  }

  async listInsurerCoverage(
    page = 1,
    limit = 10,
    filters: Record<string, any> = {},
    sortBy = 'name',
    sortOrder: 'asc' | 'desc' = 'asc',
    searchTerm?: string,
    dropdown = false,
  ) {
    const skip = (page - 1) * limit;

    const { where } = buildQueryOptions({
      entityName: 'insurercoverage',
      filters,
      sortBy,
      sortOrder,
      searchTerm,
    });

    if (dropdown) {
      const items = await this.prisma.insurerCoverage.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        select: { id: true, name: true },
      });
      return { items, total: items.length, currentPage: 0, totalPages: 0 };
    }

    const [items, total] = await Promise.all([
      this.prisma.insurerCoverage.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
      }),
      this.prisma.insurerCoverage.count({ where }),
    ]);

    return {
      items,
      total,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async updateInsurerCoverage(id: string, dto: UpdateInsurerCoverageDto) {
    const existing = await this.prisma.insurerCoverage.findUnique({ where: { id } });

    if (!existing || existing.isDeleted) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Coverage with ID ${id} not found`,
      });
    }

    if (dto.name && dto.name !== existing.name) {
      const duplicate = await this.prisma.insurerCoverage.findFirst({
        where: {
          name: dto.name,
          isDeleted: false,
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
        code: dto.code ?? existing.code,
        isActive: dto.isActive ?? existing.isActive,
        updatedAt: new Date(),
      },
    });
  }

  async deleteInsurerCoverage(ids: string[] | string) {
    const idArray = Array.isArray(ids) ? ids : [ids];

    const existing = await this.prisma.insurerCoverage.findMany({
      where: { id: { in: idArray }, isDeleted: false },
    });

    const foundIds = existing.map((e) => e.id);
    const notFound = idArray.filter((id) => !foundIds.includes(id));

    if (notFound.length > 0) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Coverage IDs not found or already deleted: ${notFound.join(', ')}`,
      });
    }

    await this.prisma.insurerCoverage.updateMany({
      where: { id: { in: foundIds } },
      data: { isDeleted: true },
    });

    return { message: 'Deleted successfully', deletedIds: foundIds };
  }
}
