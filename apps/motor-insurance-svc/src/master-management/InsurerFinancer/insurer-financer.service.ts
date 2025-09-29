import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerFinancerDto, UpdateInsurerFinancerDto } from '../model/dtos/insurer-financer.dto';


@Injectable()
export class InsurerFinancerService {
  constructor(private readonly prisma: PrismaService) {}

  async createFinancer(dto: CreateInsurerFinancerDto) {
    return this.prisma.insurerFinancer.create({
      data: {
        iplInsurerId: dto.iplInsurerId,
        iplFinancerId: dto.iplFinancerId,
        insurerFinancerId: dto.insurerFinancerId,
        name: dto.name,
        active: dto.active ?? true,
        deleted: dto.deleted ?? false,
        createdBy: dto.createdBy,
      },
    });
  }

  async getFinancer(id: string) {
    const financer = await this.prisma.insurerFinancer.findUnique({
      where: { id },
    });
    if (!financer) throw new NotFoundException(`Financer with ID ${id} not found`);
    return financer;
  }

  async updateFinancer(dto: { id: string } & UpdateInsurerFinancerDto) {
    const existing = await this.prisma.insurerFinancer.findUnique({
      where: { id: dto.id },
    });
    if (!existing) throw new NotFoundException(`Financer with ID ${dto.id} not found`);

    return this.prisma.insurerFinancer.update({
      where: { id: dto.id },
      data: { ...dto, id: undefined },
    });
  }

  async listFinancers(page: number, limit: number) {
    const skip = (page - 1) * limit;
    const [items, totalItems] = await Promise.all([
      this.prisma.insurerFinancer.findMany({
        skip,
        take: limit,
        where: { deleted: false },
      }),
      this.prisma.insurerFinancer.count({ where: { deleted: false } }),
    ]);

    return { items, totalItems };
  }

  async deleteFinancer(id: string) {
    const existing = await this.prisma.insurerFinancer.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException(`Financer with ID ${id} not found`);

    await this.prisma.insurerFinancer.delete({ where: { id } });
    return {};
  }
}
