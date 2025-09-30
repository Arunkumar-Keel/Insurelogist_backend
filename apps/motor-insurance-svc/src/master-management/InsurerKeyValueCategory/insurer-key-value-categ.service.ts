import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerKeyValueCategoryDto, UpdateInsurerKeyValueCategoryDto } from '../model/dtos/insurer-key-value-cat.dto';


@Injectable()
export class InsurerKeyValueCategoryService {
  constructor(private readonly prisma: PrismaService) {}

  async createCategory(dto: CreateInsurerKeyValueCategoryDto) {
    return this.prisma.insurerKeyValueCategory.create({
      data: {
        iplInsurerId: dto.iplInsurerId,
        categoryName: dto.categoryName,
        iplIdFormat: dto.iplIdFormat,
        description: dto.description,
        active: dto.active ?? true,
        deleted: dto.deleted ?? false,
        createdBy: dto.createdBy,
      },
    });
  }

  async getCategory(id: string) {
    const category = await this.prisma.insurerKeyValueCategory.findUnique({
      where: { id },
    });
    if (!category) throw new NotFoundException(`Category with ID ${id} not found`);
    return category;
  }

  async updateCategory(dto: { id: string } & UpdateInsurerKeyValueCategoryDto) {
    const existing = await this.prisma.insurerKeyValueCategory.findUnique({
      where: { id: dto.id },
    });
    if (!existing) throw new NotFoundException(`Category with ID ${dto.id} not found`);

    return this.prisma.insurerKeyValueCategory.update({
      where: { id: dto.id },
      data: { ...dto, id: undefined },
    });
  }

  async listCategories(page: number, limit: number) {
    const skip = (page - 1) * limit;
    const [items, totalItems] = await Promise.all([
      this.prisma.insurerKeyValueCategory.findMany({
        skip,
        take: limit,
        where: { deleted: false },
      }),
      this.prisma.insurerKeyValueCategory.count({ where: { deleted: false } }),
    ]);

    return { items, totalItems };
  }

  async deleteCategory(id: string) {
    const existing = await this.prisma.insurerKeyValueCategory.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException(`Category with ID ${id} not found`);

    await this.prisma.insurerKeyValueCategory.delete({ where: { id } });
    return {};
  }
}
