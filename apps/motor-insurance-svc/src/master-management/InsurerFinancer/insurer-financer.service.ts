import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerFinancerDto, UpdateInsurerFinancerDto } from '../model/dtos/insurer-financer.dto';
import { DynamicGrpcValidationService } from '../../../../../libs/grpc/dynamic-grpc-validation.service';

@Injectable()
export class InsurerFinancerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
  ) {}

  private async enrichFinancerData(financer: any) {
    const [insurer, generalFinancer] = await Promise.all([
      this.grpcValidator.verify(
        'masters',
        'GetInsurer',
        { id: financer.gInsurerId },
        'insurer master',
        { returnData: true }
      ).catch(() => null),
      this.grpcValidator.verify(
        'masters',
        'GetGeneralFinancerListMaster',
        { id: financer.gFinancerId },
        'general financer',
        { returnData: true }
      ).catch(() => null),
    ]);

    return {
      ...financer,
      gInsurerName: insurer?.companyName || null,
      gFinancerName: generalFinancer?.name || null,
    };
  }

  async createFinancer(dto: CreateInsurerFinancerDto) {
    const insurer = await this.grpcValidator.verify(
      'masters',
      'GetInsurer',
      { id: dto.gInsurerId },
      'insurer master',
      { returnData: true }
    );

    const isGeneralFinancerExists = await this.grpcValidator.verify(
      'masters',
      'GetGeneralFinancerListMaster',
      { id: dto.gFinancerId },
      'general financer',
      { returnData: true }
    );

    try {
      const create = await this.prisma.insurerFinancer.create({
        data: {
          gInsurerId: dto.gInsurerId,
          gFinancerId: dto.gFinancerId,
          code: dto.code,
          name: dto.name,
          isActive: dto.isActive ?? true,
          isDeleted: false,
          createdBy: dto.createdBy,
        },
      });
      
      return {
        ...create,
        gInsurerName: insurer.companyName || null,
        gFinancerName: isGeneralFinancerExists.name || null,
      };
    } catch (error) {
      console.log('Prisma error (local log):', error);
      throw error;
    }
  }

  async getFinancer(id: string) {
    const financer = await this.prisma.insurerFinancer.findUnique({
      where: { id, isDeleted: false },
    });

    if (!financer) {
      throw new RpcException({
        code: 'NOT_FOUND',
        message: `Financer with ID ${id} not found`,
      });
    }

    return this.enrichFinancerData(financer);
  }

  async updateFinancer(dto: { id: string } & UpdateInsurerFinancerDto) {
    const existing = await this.prisma.insurerFinancer.findUnique({
      where: { id: dto.id, isDeleted: false },
    });

    if (!existing) {
      throw new RpcException({
        code: 'NOT_FOUND',
        message: `Financer with ID ${dto.id} not found`,
      });
    }

    // Validate gInsurerId if provided
    if (dto.gInsurerId) {
      await this.grpcValidator.verify(
        'masters',
        'GetInsurer',
        { id: dto.gInsurerId },
        'insurer master',
        { returnData: true }
      );
    }

    // Validate gFinancerId if provided
    if (dto.gFinancerId) {
      await this.grpcValidator.verify(
        'masters',
        'GetGeneralFinancerListMaster',
        { id: dto.gFinancerId },
        'general financer',
        { returnData: true }
      );
    }

    try {
      const updated = await this.prisma.insurerFinancer.update({
        where: { id: dto.id },
        data: {
          gInsurerId: dto.gInsurerId,
          gFinancerId: dto.gFinancerId,
          code: dto.code,
          name: dto.name,
          isActive: dto.isActive,
          updatedBy: dto.updatedBy,
        },
      });

      return this.enrichFinancerData(updated);
    } catch (error) {
      throw new RpcException({
        code: 'INTERNAL_ERROR',
        message: `Failed to update financer: ${error.message}`,
      });
    }
  }

  async listFinancers(filters: {
    page: number;
    limit: number;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    active?: boolean;
    dropdown?: boolean;
    createdBy?: string;
    updatedBy?: string;
    gInsurerId?: string;
    gFinancerId?: string;
  }) {
    try {
      const {
        page,
        limit,
        searchTerm,
        sortBy = 'createdAt',
        sortOrder = 'desc',
        active,
        dropdown = false,
        createdBy,
        updatedBy,
        gInsurerId,
        gFinancerId,
      } = filters;
      const skip = (page - 1) * limit;

      const allowedSortFields = ['name', 'code', 'createdAt', 'updatedAt'];
      const orderField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
      const orderDirection = sortOrder === 'asc' ? 'asc' : 'desc';

      const where: any = { isDeleted: false };

      if (active !== undefined) where.isActive = active;
      if (createdBy) where.createdBy = createdBy;
      if (updatedBy) where.updatedBy = updatedBy;
      if (gInsurerId) where.gInsurerId = gInsurerId;
      if (gFinancerId) where.gFinancerId = gFinancerId;

      if (searchTerm) {
        where.OR = [
          { name: { contains: searchTerm, mode: 'insensitive' } },
          { code: { contains: searchTerm, mode: 'insensitive' } },
        ];
      }

      const selectFields = dropdown
        ? {
            id: true,
            gInsurerId: true,
            gFinancerId: true,
            code: true,
            name: true,
          }
        : {
            id: true,
            gInsurerId: true,
            gFinancerId: true,
            code: true,
            name: true,
            isActive: true,
            isDeleted: true,
            createdBy: true,
            updatedBy: true,
            createdAt: true,
            updatedAt: true,
          };

      const [items, totalItems] = await Promise.all([
        this.prisma.insurerFinancer.findMany({
          skip,
          take: limit,
          where,
          orderBy: { [orderField]: orderDirection },
          select: selectFields,
        }),
        this.prisma.insurerFinancer.count({ where }),
      ]);

      // Enrich all items with additional data
      const enrichedItems = await Promise.all(
        items.map(item => this.enrichFinancerData(item))
      );

      return { items: enrichedItems, totalItems };
    } catch (error) {
      throw new RpcException({
        code: 'INTERNAL_ERROR',
        message: `Failed to list financers: ${error.message}`,
      });
    }
  }

  async deleteFinancer(ids: string[]) {
    const existing = await this.prisma.insurerFinancer.findMany({
      where: {
        id: { in: ids },
        isDeleted: false,
      },
      select: { id: true },
    });

    if (existing.length !== ids.length) {
      const foundIds = existing.map(item => item.id);
      const notFoundIds = ids.filter(id => !foundIds.includes(id));
      throw new RpcException({
        code: 'NOT_FOUND',
        message: `Financer(s) with ID(s) ${notFoundIds.join(', ')} not found or already deleted`,
      });
    }

    try {
      // Soft delete by setting isDeleted to true
      await this.prisma.insurerFinancer.updateMany({
        where: { id: { in: ids } },
        data: {
          isDeleted: true,
          deletedAt: new Date(),
        },
      });

      return { deleted: ids.length, ids };
    } catch (error) {
      throw new RpcException({
        code: 'INTERNAL_ERROR',
        message: `Failed to delete financers: ${error.message}`,
      });
    }
  }
}