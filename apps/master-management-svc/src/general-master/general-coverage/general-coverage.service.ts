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

    const [coverageType, product, policyType] = await Promise.all([
      this.prisma.generalKeyValueStore.findFirst({
        where: { keyName: dto.coverageTypeKey, deleted: false },
      }),
      this.prisma.generalKeyValueStore.findFirst({
        where: { keyName: dto.productKey, deleted: false },
      }),
      this.prisma.generalKeyValueStore.findFirst({
        where: { keyName: dto.policyTypeKey, deleted: false },
      }),
    ]);

    if (!coverageType) throw new RpcException({
      code: status.NOT_FOUND,
      message: `CoverageType not found for key "${dto.coverageTypeKey}"`,
    });

    if (!product) throw new RpcException({
      code: status.NOT_FOUND,
      message: `Product not found for key "${dto.productKey}"`,
    });

    if (!policyType) throw new RpcException({
      code: status.NOT_FOUND,
      message: `PolicyType not found for key "${dto.policyTypeKey}"`,
    });

    // Generate IPL Product ID
    const iplProductId = await generateIplId({
      prefixSource: 'CP',
      model: this.prisma.generalProductCoverageMap,
      fieldName: 'iplProductId',
    });

    // Transaction for atomic operations
    const coverage = await this.prisma.$transaction(async (tx) => {
      const coverage = await tx.generalCoverage.create({
        data: {
          iplCoverageId,
          name: dto.name,
          description: dto.description,
          autoApply: dto.autoApply ?? false,
          mandatory: dto.mandatory ?? false,
          iplCoverageTypeId: coverageType.iplId ?? '',
          coverageTypeId: coverageType.id,
          active: dto.active ?? true,
        },
      });

      await tx.generalProductCoverageMap.create({
        data: {
          iplProductId,
          productId: product.id,
          coverageId: coverage.id,
          policyTypeId: policyType.id,
          iplPolicyTypeId: policyType.iplId ?? '',
        },
      });

      return coverage;
    });

    // Audit log (optional)
    await this.auditLogUtil.log({
      userId: 'system',
      action: 'CREATE',
      entity: 'GeneralCoverage',
      ip: 'unknown',
    });

    return coverage;
  } catch (error: any) {
    if (error.code === 'P2002') {
      throw new RpcException({
        code: status.ALREADY_EXISTS,
        message: `Coverage with name "${dto.name}" already exists`,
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
    include: {
      productMappings: {
        include: {
          product: { 
            select: { 
              id: true, 
              keyName: true,
              categoryId: true,
              category: {
                select: {
                  id: true,
                  categoryName: true,
                  description: true,
                  iplIdFormat: true,
                  active: true,
                  keyValues: true,
                }
              }
            } 
          },
          policyType: { 
            select: { 
              id: true, 
              keyName: true 
            } 
          },
        },
      },
    },
  });

  if (!coverage) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `Coverage with ID ${id} not found`,
    });
  }

  const mapping = coverage.productMappings?.[0];
  
  const response = {
    id: coverage.id,
    iplCoverageId: coverage.iplCoverageId,
    name: coverage.name,
    description: coverage.description,
    autoApply: coverage.autoApply,
    mandatory: coverage.mandatory,
    active: coverage.active,
    createdBy: coverage.createdBy,
    updatedBy: coverage.updatedBy,
    createdAt: coverage.createdAt,
    updatedAt: coverage.updatedAt,
    coverageTypeId: coverage.coverageTypeId,
    iplCoverageTypeId: coverage.iplCoverageTypeId,
    productId: mapping?.productId || null,
    policyTypeId: mapping?.policyTypeId || null,
    iplPolicyTypeId: mapping?.iplPolicyTypeId || null,
    product: mapping?.product
      ? {
          id: mapping.product.id,
          keyName: mapping.product.keyName,
          categoryId: mapping.product.categoryId,
          category: mapping.product.category 
            ? {
                id: mapping.product.category.id,
                categoryName: mapping.product.category.categoryName,
                description: mapping.product.category.description,
                iplIdFormat: mapping.product.category.iplIdFormat,
                active: mapping.product.category.active,
                keyValues: mapping.product.category.keyValues,
              }
            : null
        }
      : null,
    policyType: mapping?.policyType
      ? {
          id: mapping.policyType.id,
          keyName: mapping.policyType.keyName,
        }
      : null,
  };

  return response;
}

 async listGeneralCoverage(
  page: number,
  limit: number,
  filters: Record<string, any> = {},
  sort: 1 | -1 = 1
): Promise<{
  items: any[];
  total: number;
  currentPage: number;
  totalPages: number;
  limit: number;
}> {
  const skip = (page - 1) * limit;

  const where: any = {};
  if (filters.active !== undefined) where.active = filters.active;
  if (filters.deleted !== undefined) where.deleted = filters.deleted;
  else where.deleted = false; 
  if (filters.createdBy) where.createdBy = filters.createdBy;
  if (filters.updatedBy) where.updatedBy = filters.updatedBy;
  if (filters.autoApply !== undefined) where.autoApply = filters.autoApply;
  if (filters.mandatory !== undefined) where.mandatory = filters.mandatory;

  if (filters.name) {
    where.name = { contains: filters.name, mode: "insensitive" };
  }

  if (filters.description) {
    where.description = { contains: filters.description, mode: "insensitive" };
  }

  if (filters.productId || filters.policyTypeId) {
    where.productMappings = {
      some: {
        ...(filters.productId && { productId: filters.productId }),
        ...(filters.policyTypeId && { policyTypeId: filters.policyTypeId }),
      }
    };
  }

  const sortDirection = sort === 1 ? "desc" : "asc";

  const [coverages, total] = await this.prisma.$transaction([
    this.prisma.generalCoverage.findMany({
      where,
      skip,
      take: limit,
      orderBy: { name: sortDirection },
      include: {
        productMappings: {
          include: {
            product: { 
              select: { 
                id: true, 
                keyName: true,
                categoryId: true,
                category: {
                  select: {
                    id: true,
                    categoryName: true,
                    description: true,
                    iplIdFormat: true,
                    active: true,
                    keyValues: true,
                  }
                }
              } 
            },
            policyType: { 
              select: { 
                id: true, 
                keyName: true 
              } 
            },
          },
        },
      },
    }),
    this.prisma.generalCoverage.count({ where }),
  ]);

  const items = coverages.map((coverage) => {
    const mapping = coverage.productMappings?.[0]; 
    
    return {
      id: coverage.id,
      iplCoverageId: coverage.iplCoverageId,
      name: coverage.name,
      description: coverage.description,
      autoApply: coverage.autoApply,
      mandatory: coverage.mandatory,
      active: coverage.active,
      createdBy: coverage.createdBy,
      updatedBy: coverage.updatedBy,
      createdAt: coverage.createdAt,
      updatedAt: coverage.updatedAt,
      coverageTypeId: coverage.coverageTypeId,
      iplCoverageTypeId: coverage.iplCoverageTypeId,
      productId: mapping?.productId || null,
      policyTypeId: mapping?.policyTypeId || null,
      iplPolicyTypeId: mapping?.iplPolicyTypeId || null,
      product: mapping?.product
        ? {
            id: mapping.product.id,
            keyName: mapping.product.keyName,
            categoryId: mapping.product.categoryId,
            category: mapping.product.category 
              ? {
                  id: mapping.product.category.id,
                  categoryName: mapping.product.category.categoryName,
                  description: mapping.product.category.description,
                  iplIdFormat: mapping.product.category.iplIdFormat,
                  active: mapping.product.category.active,
                  keyValues: mapping.product.category.keyValues,
                }
              : null
          }
        : null,
      policyType: mapping?.policyType
        ? {
            id: mapping.policyType.id,
            keyName: mapping.policyType.keyName,
          }
        : null,
    };
  });
  return {
    items,
    total,
    currentPage: page,
    totalPages: Math.ceil(total / limit),
    limit,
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