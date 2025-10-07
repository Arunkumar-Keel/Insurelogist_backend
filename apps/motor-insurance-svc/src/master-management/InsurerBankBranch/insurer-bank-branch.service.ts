import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerBankDto, UpdateInsurerBankDto } from '../model/dtos/insurer-bank.dto';
import { CreateInsurerBankBranchDto } from '../model/dtos/insurer-bank-branch.dto';


@Injectable()
export class InsurerBankBranchService {
  constructor(private readonly prisma: PrismaService) {}

  async createBankBranch(dto: CreateInsurerBankBranchDto) {
    return this.prisma.insurerBankBranch.create({
      data: {
        iplInsurerId: dto.iplInsurerId,
        iplBankBranchId: dto.iplBankBranchId,
        insurerBranchId: dto.insurerBranchId,
        insurerBankId : dto.insurerBankId,
        bankId : dto.bankId,
        name: dto.name,
        code : dto.code,
        active: dto.active ?? true,
        deleted: dto.deleted ?? false,
        createdBy: dto.createdBy,
      },
    });
  }

  async getBankBranch(id: string) {
    const bank = await this.prisma.insurerBankBranch.findUnique({
      where: { id },
    });
    if (!bank) throw new NotFoundException(`Bank Branch with ID ${id} not found`);
    return bank;
  }

  async updateBankBranch(dto: { id: string } & UpdateInsurerBankDto) {
    const existing = await this.prisma.insurerBankBranch.findUnique({
      where: { id: dto.id },
    });
    if (!existing) throw new NotFoundException(`Bank with ID ${dto.id} not found`);

    return this.prisma.insurerBankBranch.update({
      where: { id: dto.id },
      data: { ...dto, id: undefined },
    });
  }

  async listBankBranches(page: number, limit: number) {
    const skip = (page - 1) * limit;
    const [items, totalItems] = await Promise.all([
      this.prisma.insurerBankBranch.findMany({
        skip,
        take: limit,
        where: { deleted: false },
      }),
      this.prisma.insurerBankBranch.count({ where: { deleted: false } }),
    ]);

    return { items, totalItems };
  }

  async deleteBankBranch(id: string) {
    const existing = await this.prisma.insurerBankBranch.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException(`Bank Branch with ID ${id} not found`);

    await this.prisma.insurerBankBranch.delete({ where: { id } });
    return {};
  }
}
