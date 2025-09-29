import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreatePreviousInsurerMasterDto,
  UpdatePreviousInsurerMasterDto,
} from '../master-management/dtos/prev-insurer-master.dto';

@Injectable()
export class InsurerPreviousInsurerService {
  constructor(private readonly prisma: PrismaService) {}

  async createPreviousInsurer(dto: CreatePreviousInsurerMasterDto) {
    return this.prisma.insurerPreviousInsurer.create({
      data: {
        iplInsurerId: dto.iplInsurerId,
        iplPrevInsId: dto.iplPrevInsId,
        prevInsurerName: dto.prevInsurerName,
        prevInsId: dto.prevInsId,
        iplBusinessTypeId: dto.iplBusinessTypeId,
        active: dto.active ?? true,
        deleted: dto.deleted ?? false,
        createdBy: dto.createdBy,
      },
    });
  }

  async getPreviousInsurer(id: string) {
    const insurer = await this.prisma.insurerPreviousInsurer.findUnique({
      where: { id },
    });
    if (!insurer)
      throw new NotFoundException(`Previous Insurer with ID ${id} not found`);
    return insurer;
  }

  async updatePreviousInsurer(dto: { id: string } & UpdatePreviousInsurerMasterDto) {
    const existing = await this.prisma.insurerPreviousInsurer.findUnique({
      where: { id: dto.id },
    });
    if (!existing)
      throw new NotFoundException(`Previous Insurer with ID ${dto.id} not found`);

    return this.prisma.insurerPreviousInsurer.update({
      where: { id: dto.id },
      data: { ...dto, id: undefined },
    });
  }

  async listPreviousInsurers(page: number, limit: number) {
    const skip = (page - 1) * limit;
    const [items, totalItems] = await Promise.all([
      this.prisma.insurerPreviousInsurer.findMany({
        skip,
        take: limit,
        where: { deleted: false },
      }),
      this.prisma.insurerPreviousInsurer.count({ where: { deleted: false } }),
    ]);

    return { items, totalItems };
  }

  async deletePreviousInsurer(id: string) {
    const existing = await this.prisma.insurerPreviousInsurer.findUnique({
      where: { id },
    });
    if (!existing)
      throw new NotFoundException(`Previous Insurer with ID ${id} not found`);

    await this.prisma.insurerPreviousInsurer.delete({ where: { id } });
    return {};
  }
}
