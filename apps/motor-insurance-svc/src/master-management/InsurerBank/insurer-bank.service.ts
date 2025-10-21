import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerBankDto, UpdateInsurerBankDto } from '../model/dtos/insurer-bank.dto';


@Injectable()
export class InsurerBankService {
  constructor(private readonly prisma: PrismaService) {}

  async createBank(dto: CreateInsurerBankDto) {
    return this.prisma.insurerBank.create({
      data: {
        iplInsurerId: dto.iplInsurerId,
        iplBankId: dto.iplBankId,
        insurerBankId: dto.insurerBankId,
        name: dto.name,
        active: dto.active ?? true,
        deleted: dto.deleted ?? false,
        createdBy: dto.createdBy,
      },
    });
  }

  async getBank(id: string) {
    const bank = await this.prisma.insurerBank.findUnique({
      where: { id },
    });
    if (!bank) throw new NotFoundException(`Bank with ID ${id} not found`);
    return bank;
  }

  async updateBank(dto: { id: string } & UpdateInsurerBankDto) {
    const existing = await this.prisma.insurerBank.findUnique({
      where: { id: dto.id },
    });
    if (!existing) throw new NotFoundException(`Bank with ID ${dto.id} not found`);

    return this.prisma.insurerBank.update({
      where: { id: dto.id },
      data: { ...dto, id: undefined },
    });
  }

  async listBanks(filters: {
    page: number;
    limit: number;
    searchTerm?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    active?: boolean;
    deleted?: boolean;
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
       const allowedSortFields = ['name', 'createdAt', 'updatedAt'];
    const orderField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const orderDirection = sortOrder === 'asc' ? 'asc' : 'desc'; 
        const where: any = { deleted : false};

         if (active !== undefined) where.active = active;
    if (searchTerm) where.name = { contains: searchTerm, mode: 'insensitive' };
   
            const selectFields = dropdown
      ? {
        id: true,
        iplInsurerId : true,
        iplBankId : true,
        insurerBankId : true,
        name: true,
      }
      : {
        id: true,
         iplInsurerId : true,
        iplBankId : true,
        insurerBankId : true,
        name : true,
        active: true,
        deleted: true,
        createdBy: true,
        updatedBy: true,
        createdAt: true,
        updatedAt: true,
      };

    const [items, totalItems] = await Promise.all([
      this.prisma.insurerBank.findMany({
        skip,
        take: limit,
        where: { deleted: false },
        orderBy : {[orderField] : orderDirection}, select : selectFields
      }),
      this.prisma.insurerBank.count({ where: { deleted: false } }),
    ]);

    return { items, totalItems };
  }

  async deleteBank(id: string) {
    const existing = await this.prisma.insurerBank.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException(`Bank with ID ${id} not found`);

    await this.prisma.insurerBank.delete({ where: { id } });
    return {};
  }
}
