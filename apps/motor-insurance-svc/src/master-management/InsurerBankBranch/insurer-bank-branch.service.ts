import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerBankBranchDto, UpdateInsurerBankBranchDto } from '../model/dtos/insurer-bank-branch.dto';
import { DynamicGrpcValidationService } from '../../../../../libs/grpc/dynamic-grpc-validation.service';

@Injectable()
export class InsurerBankBranchService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
  ) {}

  async createBankBranch(dto: CreateInsurerBankBranchDto) {
    try {
      const [gInsurer, gBranch] = await Promise.all([
        this.grpcValidator.verify(
          'masters',
          'GetInsurer',
          { id: dto.gInsurerId },
          'insurer master',
          { returnData: true },
        ),
        this.grpcValidator.verify(
          'masters',
          'GetBranch',
          { id: dto.gBankBranchId },
          'General Bank Branch',
          { returnData: true },
        ),
      ]);

      const create = await this.prisma.insurerBankBranch.create({
        data: {
          gInsurerId: dto.gInsurerId,
          gBankBranchId: dto.gBankBranchId,
          code: dto.code,
          name: dto.name,
          branchCode: dto.branchCode,
          iBankId: dto.iBankId,
          isActive: dto.isActive ?? true,
          isDeleted: false,
          createdBy: dto.createdBy,
        },
      });

      return {
        ...create,
        gInsurerName: gInsurer.companyName || null,
        gBankBranchName: gBranch.name || null,
      };
    } catch (error) {
      throw new RpcException({
        code: 'INTERNAL_ERROR',
        message: `Failed to create bank branch: ${error.message}`,
      });
    }
  }

  async getBankBranch(id: string) {
    const bankBranch = await this.prisma.insurerBankBranch.findUnique({
      where: { id, isDeleted: false },
    });

    if (!bankBranch) {
      throw new RpcException({
        code: 'NOT_FOUND',
        message: `Bank Branch with ID ${id} not found`,
      });
    }

    return this.enrichWithNames(bankBranch);
  }

  async updateBankBranch(dto: { id: string } & UpdateInsurerBankBranchDto) {
    const existing = await this.prisma.insurerBankBranch.findUnique({
      where: { id: dto.id, isDeleted: false },
    });

    if (!existing) {
      throw new RpcException({
        code: 'NOT_FOUND',
        message: `Bank Branch with ID ${dto.id} not found`,
      });
    }

    try {
      // Validate if fields are being updated
      if (dto.gInsurerId) {
        await this.grpcValidator.verify(
          'masters',
          'GetInsurer',
          { id: dto.gInsurerId },
          'insurer master',
          { returnData: true },
        );
      }

      if (dto.gBankBranchId) {
        await this.grpcValidator.verify(
          'masters',
          'GetBranch',
          { id: dto.gBankBranchId },
          'General Bank Branch',
          { returnData: true },
        );
      }

      const updated = await this.prisma.insurerBankBranch.update({
        where: { id: dto.id },
        data: {
          gInsurerId: dto.gInsurerId ?? existing.gInsurerId,
          gBankBranchId: dto.gBankBranchId ?? existing.gBankBranchId,
          code: dto.code ?? existing.code,
          name: dto.name ?? existing.name,
          branchCode: dto.branchCode ?? existing.branchCode,
          iBankId: dto.iBankId ?? existing.iBankId,
          isActive: dto.isActive ?? existing.isActive,
          updatedBy: dto.updatedBy,
          updatedAt: new Date(),
        },
      });

      return this.enrichWithNames(updated);
    } catch (error) {
      throw new RpcException({
        code: 'INTERNAL_ERROR',
        message: `Failed to update bank branch: ${error.message}`,
      });
    }
  }

  async listBankBranches(filters: {
    page: number;
    limit: number;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    active?: boolean;
    dropdown?: boolean;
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
      } = filters;
      const skip = (page - 1) * limit;

      const allowedSortFields = ['name', 'code', 'branchCode', 'createdAt', 'updatedAt'];
      const orderField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
      const orderDirection = sortOrder === 'asc' ? 'asc' : 'desc';

      const where: any = { isDeleted: false };

      if (active !== undefined) where.isActive = active;
      if (searchTerm) {
        where.OR = [
          { name: { contains: searchTerm, mode: 'insensitive' } },
          { code: { contains: searchTerm, mode: 'insensitive' } },
          { branchCode: { contains: searchTerm, mode: 'insensitive' } },
        ];
      }

      const selectFields = dropdown
        ? {
            id: true,
            gInsurerId: true,
            gBankBranchId: true,
            code: true,
            name: true,
            branchCode: true,
            iBankId: true,
          }
        : {
            id: true,
            gInsurerId: true,
            gBankBranchId: true,
            code: true,
            name: true,
            branchCode: true,
            iBankId: true,
            isActive: true,
            isDeleted: true,
            createdBy: true,
            updatedBy: true,
            createdAt: true,
            updatedAt: true,
          };

      const [items, totalItems] = await Promise.all([
        this.prisma.insurerBankBranch.findMany({
          skip,
          take: limit,
          where,
          orderBy: { [orderField]: orderDirection },
          select: selectFields,
        }),
        this.prisma.insurerBankBranch.count({ where }),
      ]);

      // Enrich items with names if not dropdown
      const enrichedItems = dropdown
        ? items
        : await Promise.all(items.map((item) => this.enrichWithNames(item)));

      return { items: enrichedItems, totalItems };
    } catch (error) {
      throw new RpcException({
        code: 'INTERNAL_ERROR',
        message: `Failed to list bank branches: ${error.message}`,
      });
    }
  }

  async deleteBankBranch(ids: string[]) {
    const existing = await this.prisma.insurerBankBranch.findMany({
      where: {
        id: { in: ids },
        isDeleted: false,
      },
      select: { id: true },
    });

    if (existing.length !== ids.length) {
      const foundIds = existing.map((item) => item.id);
      const notFoundIds = ids.filter((id) => !foundIds.includes(id));
      throw new RpcException({
        code: 'NOT_FOUND',
        message: `Bank Branch(es) with ID(s) ${notFoundIds.join(', ')} not found or already deleted`,
      });
    }

    try {
      await this.prisma.insurerBankBranch.updateMany({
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
        message: `Failed to delete bank branches: ${error.message}`,
      });
    }
  }

  private async enrichWithNames(bankBranch: any) {
    try {
      const [gInsurer, gBranch] = await Promise.all([
        this.grpcValidator
          .verify(
            'masters',
            'GetInsurer',
            { id: bankBranch.gInsurerId },
            'insurer master',
            { returnData: true },
          )
          .catch(() => null),
        this.grpcValidator
          .verify(
            'masters',
            'GetBranch',
            { id: bankBranch.gBankBranchId },
            'General Bank Branch',
            { returnData: true },
          )
          .catch(() => null),
      ]);

      return {
        ...bankBranch,
        gInsurerName: gInsurer?.companyName || null,
        gBankBranchName: gBranch?.name || null,
      };
    } catch (error) {
      return {
        ...bankBranch,
        gInsurerName: null,
        gBankBranchName: null,
      };
    }
  }
}