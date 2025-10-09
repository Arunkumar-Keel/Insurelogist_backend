import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerMakeDto, UpdateInsurerMakeDto } from '../model/dtos/insurer-make.dto';

@Injectable()
export class InsurerModelService {
  constructor(private readonly prisma: PrismaService) {}

  async createModel(dto: CreateInsurerMakeDto) {
    try {
      return await this.prisma.insurerMake.create({ data: dto });
    } catch (error) {
      throw new RpcException(error.message);
    }
  }

  async getModel(id: string) {
    const make = await this.prisma.insurerMake.findUnique({ where: { id: id } });
    if (!make) throw new RpcException(`Insurer Make with ID ${id} not found`);
    return make;
  }

  async listModel(page: number, limit: number) {
    const skip = (page - 1) * limit;
    const [items, totalItems] = await Promise.all([
      this.prisma.insurerMake.findMany({ skip, take: limit }),
      this.prisma.insurerMake.count(),
    ]);

    return { items, totalItems };
  }

  async updateModel(id: string, dto: UpdateInsurerMakeDto) {
    const existing = await this.prisma.insurerMake.findUnique({ where: { id: id } });
    if (!existing) throw new RpcException(`Insurer Make with ID ${id} not found`);

    return this.prisma.insurerMake.update({
      where: { id: id },
      data: dto,
    });
  }

  async deleteModel(id: string) {
    const existing = await this.prisma.insurerMake.findUnique({ where: { id: id } });
    if (!existing) throw new RpcException(`Insurer Make with ID ${id} not found`);

    await this.prisma.insurerMake.update({
      where: { id: id },
      data: { deleted: true },
    });

    return {};
  }
}
