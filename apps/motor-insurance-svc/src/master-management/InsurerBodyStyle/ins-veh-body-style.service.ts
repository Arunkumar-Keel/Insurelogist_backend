import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerVehBodyStyleDto, UpdateInsurerVehBodyStyleDto } from '../model/dtos/insurer-bank-style.dto';


@Injectable()
export class InsurerVehicleBodyStyleService {
  constructor(private readonly prisma: PrismaService) {}

  async createVehicleBodyStyle(dto: CreateInsurerVehBodyStyleDto) {
    return this.prisma.insurerBodyStyle.create({
      data: {
        iplInsurerId: dto.iplInsurerId,
        iplBodyStyleId: dto.iplBodyStyleId,
        insurerBodyStyleId: dto.insurerBodyStyleId,
        name: dto.name,
        insurerBodyTypeId : dto.insurerBodyTypeId,
        bodyTypeId : dto.bodyTypeId,
        active: dto.active ?? true,
        deleted: dto.deleted ?? false,
        createdBy: dto.createdBy,
      },
    });
  }

  async getVehicleBodyStyle(id: string) {
    const BodyType = await this.prisma.insurerBodyStyle.findUnique({
      where: { id },
    });
    if (!BodyType) throw new NotFoundException(`vehicle body style with ID ${id} not found`);
    return BodyType;
  }

  async updateVehicleBodyStyle(dto: { id: string } & UpdateInsurerVehBodyStyleDto) {
    const existing = await this.prisma.insurerBodyStyle.findUnique({
      where: { id: dto.id },
    });
    if (!existing) throw new NotFoundException(`vehicle body style with ID ${dto.id} not found`);

    return this.prisma.insurerBodyStyle.update({
      where: { id: dto.id },
      data: { ...dto, id: undefined },
    });
  }

  async listVehicleBodyStyle(page: number, limit: number) {
    const skip = (page - 1) * limit;
    const [items, totalItems] = await Promise.all([
      this.prisma.insurerBodyStyle.findMany({
        skip,
        take: limit,
        where: { deleted: false },
      }),
      this.prisma.insurerBodyStyle.count({ where: { deleted: false } }),
    ]);

    return { items, totalItems };
  }

  async deleteVehicleBodyStyle(id: string) {
    const existing = await this.prisma.insurerBodyStyle.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException(`vehicle body style with ID ${id} not found`);

    await this.prisma.insurerBodyStyle.delete({ where: { id } });
    return {};
  }
}
