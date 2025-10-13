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

  async listBanks(page: number, limit: number) {
    const skip = (page - 1) * limit;
    const [items, totalItems] = await Promise.all([
      this.prisma.insurerBank.findMany({
        skip,
        take: limit,
        where: { deleted: false },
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
