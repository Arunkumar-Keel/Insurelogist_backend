import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js/build/src';
import {
  CreateInsurerCoverageDto,
  UpdateInsurerCoverageDto,
} from './dto/insurer-coverage.dto';
import { DynamicGrpcValidationService } from '../../../../../libs/grpc/dynamic-grpc-validation.service';

@Injectable()
export class InsurerCoverageService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
  ) {}

  async createInsurerCoverage(dto: CreateInsurerCoverageDto) {
    try {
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

      const insurer = await this.grpcValidator.verify(
        'masters',
        'GetInsurer',
        { id: dto.gInsurerId },
        'insurer master',
        { returnData: true }
      );

      const coverage = await this.grpcValidator.verify(
        'masters',
        'GetGeneralCoverage',
        { id: dto.gCoverageId },
        'general coverage',
        { returnData: true }
      );

      if (dto.gCoverageTypeId) {
        await this.grpcValidator.verify(
          'masters',
          'GetCoverageType',
          { id: dto.gCoverageTypeId },
          'coverage type',
          { returnData: true }
        );
      }

      const create = await this.prisma.insurerCoverage.create({
        data: {
          gInsurerId: dto.gInsurerId,
          gCoverageId: dto.gCoverageId,
          gCoverageTypeId: dto.gCoverageTypeId,
          name: dto.name,
          code: dto.code,
          isActive: dto.isActive ?? true,
        },
      });

      return {
        ...create,
        gInsurerName: insurer.companyName || null,
        gCoverageName: coverage.name || null,
      };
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

    return this.enrichWithNames(coverage);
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

    const where: Record<string, any> = { isDeleted: false };

    if (filters.gInsurerId) where.gInsurerId = filters.gInsurerId;
    if (filters.gCoverageTypeId) where.gCoverageTypeId = filters.gCoverageTypeId;
    if (filters.isActive !== undefined) where.isActive = filters.isActive;
    if (filters.deleted !== undefined) where.isDeleted = filters.deleted;
    if (filters.createdBy) where.createdBy = filters.createdBy;
    if (filters.updatedBy) where.updatedBy = filters.updatedBy;

    if (searchTerm && searchTerm.trim()) {
      where.OR = [
        { name: { contains: searchTerm, mode: 'insensitive' } },
        { description: { contains: searchTerm, mode: 'insensitive' } },
      ];
    }

    if (dropdown) {
      const items = await this.prisma.insurerCoverage.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        select: { id: true, name: true },
      });

      return {
        items,
        total: items.length,
        currentPage: 0,
        totalPages: 0,
      };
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

    const enrichedItems = await Promise.all(
      items.map((item) => this.enrichWithNames(item))
    );

    return {
      items: enrichedItems,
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

    if (dto.gInsurerId) {
      await this.grpcValidator.verify(
        'masters',
        'GetInsurer',
        { id: dto.gInsurerId },
        'insurer master',
        { returnData: true }
      );
    }

    if (dto.gCoverageId) {
      await this.grpcValidator.verify(
        'masters',
        'GetGeneralCoverage',
        { id: dto.gCoverageId },
        'general coverage',
        { returnData: true }
      );
    }

    if (dto.gCoverageTypeId) {
      await this.grpcValidator.verify(
        'masters',
        'GetCoverageType',
        { id: dto.gCoverageTypeId },
        'coverage type',
        { returnData: true }
      );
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

    const updated = await this.prisma.insurerCoverage.update({
      where: { id },
      data: {
        gInsurerId: dto.gInsurerId ?? existing.gInsurerId,
        gCoverageId: dto.gCoverageId ?? existing.gCoverageId,
        gCoverageTypeId: dto.gCoverageTypeId ?? existing.gCoverageTypeId,
        name: dto.name ?? existing.name,
        code: dto.code ?? existing.code,
        isActive: dto.isActive ?? existing.isActive,
        updatedAt: new Date(),
      },
    });

    return this.enrichWithNames(updated);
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

  private async enrichWithNames(coverage: any) {
    try {
      const [insurer, generalCoverage] = await Promise.all([
        this.grpcValidator.verify(
          'masters',
          'GetInsurer',
          { id: coverage.gInsurerId },
          'insurer master',
          { returnData: true }
        ).catch(() => null),
        this.grpcValidator.verify(
          'masters',
          'GetGeneralCoverage',
          { id: coverage.gCoverageId },
          'general coverage',
          { returnData: true }
        ).catch(() => null),
      ]);

      return {
        ...coverage,
        gInsurerName: insurer?.companyName || null,
        gCoverageName: generalCoverage?.name || null,
      };
    } catch (error) {
      return {
        ...coverage,
        gInsurerName: null,
        gCoverageName: null,
      };
    }
  }
}