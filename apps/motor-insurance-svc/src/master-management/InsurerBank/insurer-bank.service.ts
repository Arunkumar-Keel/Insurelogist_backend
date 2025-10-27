import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerBankDto, UpdateInsurerBankDto } from '../model/dtos/insurer-bank.dto';
import { RpcException } from '@nestjs/microservices';

@Injectable()
export class InsurerBankService {
  constructor(private readonly prisma: PrismaService) {}

  async createBank(dto: CreateInsurerBankDto) {
    return this.prisma.insurerBank.create({
      data: {
        gInsurerId: dto.gInsurerId,
        gBankId: dto.gBankId,
        code: dto.code,
        name: dto.name,
        isActive: dto.isActive ?? true,
        createdBy: dto.createdBy,
      },
    });
  }

  async getBank(id: string) {
    const bank = await this.prisma.insurerBank.findUnique({
      where: { id, isDeleted: false },
    });
    if (!bank) throw new NotFoundException(`Bank with ID ${id} not found`);
    return bank;
  }

  async updateBank(dto: { id: string } & UpdateInsurerBankDto) {
    const existing = await this.prisma.insurerBank.findUnique({
      where: { id: dto.id, isDeleted: false },
    });
    if (!existing) throw new NotFoundException(`Bank with ID ${dto.id} not found`);

    return this.prisma.insurerBank.update({
      where: { id: dto.id },
      data: {
        gInsurerId: dto.gInsurerId,
        gBankId: dto.gBankId,
        code: dto.code,
        name: dto.name,
        isActive: dto.isActive,
        updatedBy: dto.updatedBy,
      },
    });
  }

  async listBanks(filters: {
    page: number;
    limit: number;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    active?: boolean;
    dropdown?: boolean;
  }) {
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
    const allowedSortFields = ['name', 'code', 'createdAt', 'updatedAt'];
    const orderField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const orderDirection = sortOrder === 'asc' ? 'asc' : 'desc';

    const where: any = { isDeleted: false };

    if (active !== undefined) where.isActive = active;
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
          gBankId: true,
          code: true,
          name: true,
        }
      : {
          id: true,
          gInsurerId: true,
          gBankId: true,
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
      this.prisma.insurerBank.findMany({
        skip,
        take: limit,
        where,
        orderBy: { [orderField]: orderDirection },
        select: selectFields,
      }),
      this.prisma.insurerBank.count({ where }),
    ]);

    return { items, totalItems };
  }

  async deleteBank(ids: string[]) {
    const existing = await this.prisma.insurerBank.findMany({
      where: {
        id: { in: ids },
        isDeleted: false,
      },
      select: { id: true },
    });

    if (existing.length !== ids.length) {
      const foundIds = existing.map(item => item.id);
      const notFoundIds = ids.filter(id => !foundIds.includes(id));
      throw new RpcException(
        `Bank(s) with ID(s) ${notFoundIds.join(', ')} not found or already deleted`
      );
    }

    await this.prisma.insurerBank.updateMany({
      where: { id: { in: ids } },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
      },
    });

    return { deleted: ids.length, ids };
  }
}