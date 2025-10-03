import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateGeneralCoveragesDto, SearchGeneralCoverageDto, UpdateCoveragedto } from './dto/general-coverage.dto';
import { generateIplId } from '@app/shared/utils/iplIdGenerator';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { AuditLogUtil } from '../../auditlog/auditlog';

@Injectable()
export class GeneralCoverageService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogUtil: AuditLogUtil,
  ) { }

  async createGeneralCoverage(dto: CreateGeneralCoveragesDto) {
    try {
      const iplCoverageId = await generateIplId({
        prefixSource: dto.name,
        model: this.prisma.generalCoverage,
        fieldName: 'iplCoverageId',
      });

      // Validate referenced entities exist
      const coverageType = await this.prisma.generalKeyValueStore.findUnique({
        where: { id: dto.coverageTypeId, deleted: false },
      });
      if (!coverageType) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `Referenced coverageTypeId ${dto.coverageTypeId} does not exist`,
        });
      }

      const product = await this.prisma.generalKeyValueStore.findUnique({
        where: { id: dto.productId, deleted: false },
      });
      if (!product) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `Referenced productId ${dto.productId} does not exist`,
        });
      }

      const policyType = await this.prisma.generalKeyValueStore.findUnique({
        where: { id: dto.policyTypeId, deleted: false },
      });
      if (!policyType) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: `Referenced policyTypeId ${dto.policyTypeId} does not exist`,
        });
      }

      // Generate IPL Product ID
      const iplProductId = await generateIplId({
        prefixSource: 'CP',
        model: this.prisma.generalProductCoverageMap,
        fieldName: 'iplProductId',
      });

      // Use transaction for atomic operations
      const coverage = await this.prisma.$transaction(async (tx) => {
        // Create coverage
        const coverage = await tx.generalCoverage.create({
          data: {
            iplCoverageId,
            name: dto.name,
            description: dto.description,
            autoApply: dto.autoApply,
            mandatory: dto.mandatory,
            iplCoverageTypeId: dto.iplCoverageTypeId,
            coverageTypeId: dto.coverageTypeId,
            active: dto.active ?? true,
          },
        });

        // Create product coverage mapping
        await tx.generalProductCoverageMap.create({
          data: {
            productId: dto.productId,
            coverageId: coverage.id,
            policyTypeId: dto.policyTypeId,
            iplProductId,
            iplPolicyTypeId: dto.iplPolicyTypeId ?? '',
          },
        });

        return coverage;
      });

      // Safe audit logging
      await this.auditLogUtil.log({
        userId:'system',
        action: 'CREATE',
        entity: 'GeneralCoverage',
        ip:  'unknown',
      });

      return coverage;
    } catch (error: any) {
      // Handle unique constraint violations
      if (error.code === 'P2002') {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Coverage with name "${dto.name}" already exists`,
        });
      }

      // Handle foreign key constraint violations
      if (error.code === 'P2003') {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: 'Referenced foreign key does not exist (invalid productId, policyTypeId, or coverageTypeId).',
        });
      }

      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || 'Internal server error',
      });
    }
  }

  async listGeneralCoverageAll() {
    const coverages = await this.prisma.generalCoverage.findMany({
      where: { deleted: false },
    });

    // Don't throw error if no coverages found - return empty array
    return { items: coverages };
  }

  async getGeneralCoverage(id: string) {
    const coverage = await this.prisma.generalCoverage.findUnique({
      where: { id, deleted: false },
    });

    if (!coverage) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Coverage with ID ${id} not found`,
      });
    }

    return coverage;
  }

  async listGeneralCoverage(
    page: number = 1,
    limit: number = 10,
    filters: {
      active?: boolean;
      deleted?: boolean;
      createdBy?: string;
      updatedBy?: string;
      name?: string;
      description?: string;
      autoApply?: boolean;
      mandatory?: boolean;
    } = {},
    sort: number = 1 // Default to descending
  ) {
    const where: any = { deleted: false };

    // Apply filters
    if (filters.active !== undefined) where.active = filters.active;
    if (filters.deleted !== undefined) where.deleted = filters.deleted;
    if (filters.createdBy) where.createdBy = filters.createdBy;
    if (filters.updatedBy) where.updatedBy = filters.updatedBy;
    if (filters.autoApply !== undefined) where.autoApply = filters.autoApply;
    if (filters.mandatory !== undefined) where.mandatory = filters.mandatory;

    if (filters.name) {
      where.name = {
        contains: filters.name,
        mode: "insensitive",
      };
    }

    if (filters.description) {
      where.description = {
        contains: filters.description,
        mode: "insensitive",
      };
    }

    const skip = (page - 1) * limit;

    // Sorting by name (1 = desc, -1 = asc)
    const sortDirection = sort === 1 ? "desc" : "asc";

    const [items, total] = await this.prisma.$transaction([
      this.prisma.generalCoverage.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: sortDirection },
      }),
      this.prisma.generalCoverage.count({ where }),
    ]);

    return {
      items,
      totalItems: total,
      currentPage: page,
      totalPages: Math.ceil(total / limit)
    };
  }

  async updateGeneralCoverage(id: string, dto: UpdateCoveragedto) {
    const existing = await this.prisma.generalCoverage.findUnique({
      where: { id, deleted: false }
    });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Coverage with ID ${id} not found`,
      });
    }

    // Check for duplicate name if it's being updated
    if (dto.name && dto.name !== existing.name) {
      const duplicate = await this.prisma.generalCoverage.findFirst({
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

    const updatedCoverage = await this.prisma.generalCoverage.update({
      where: { id },
      data: {
        name: dto.name ?? existing.name,
        description: dto.description ?? existing.description,
        autoApply: dto.autoApply ?? existing.autoApply,
        mandatory: dto.mandatory ?? existing.mandatory,
        active: dto.active ?? existing.active,
        updatedAt: new Date(),
      },
    });

    // Audit log the update
    await this.auditLogUtil.log({
      userId:  'system',
      action: 'UPDATE',
      entity: 'GeneralCoverage',
      ip: '123',
    });

    return updatedCoverage;
  }

  async deleteGeneralCoverage(id: string) {
    const existing = await this.prisma.generalCoverage.findUnique({
      where: { id, deleted: false },
    });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Coverage with ID ${id} not found`,
      });
    }

    // Soft delete instead of hard delete
    await this.prisma.generalCoverage.update({
      where: { id },
      data: { deleted: true },
    });

    // Audit log the deletion
    await this.auditLogUtil.log({
      userId: 'system',
      action: 'DELETE',
      entity: 'GeneralCoverage',
      ip: 'unknown',
    });

    return { message: `Coverage with ID ${id} deleted successfully` };
  }

  async GeneralCoverageSearch(dto: SearchGeneralCoverageDto) {
    const { page = 1, limit = 10, search } = dto;
    const skip = (page - 1) * limit;
    const where: any = { deleted: false };

    if (search && search.trim() !== '') {
      const term = search.trim();
      where.OR = [
        { name: { contains: term, mode: 'insensitive' } },
        { description: { contains: term, mode: 'insensitive' } },
        { iplCoverageId: { contains: term, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.generalCoverage.findMany({
        skip,
        take: limit,
        where,
        orderBy: { name: 'asc' },
      }),
      this.prisma.generalCoverage.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }
}