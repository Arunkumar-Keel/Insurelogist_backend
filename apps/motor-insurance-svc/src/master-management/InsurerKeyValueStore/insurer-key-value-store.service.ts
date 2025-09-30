import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerKeyValueStoreDto, UpdateInsurerKeyValueStoreDto } from '../model/dtos/insurer-key-value-store.dto';

@Injectable()
export class InsuranceKeyValueStoreService {
  constructor(private readonly prisma: PrismaService) {}

  async createStore(dto: CreateInsurerKeyValueStoreDto) {
    return this.prisma.insurerKeyValueStore.create({
      data: {
        iplInsurerId: dto.iplInsurerId,
        categoryId: dto.categoryId,
        iplId: dto.iplId,
        keyName: dto.keyName,
        insurerValueId: dto.insurerValueId,
        parentKeyId: dto.parentKeyId,
        sortOrder: dto.sortOrder ?? 0,
        active: dto.active ?? true,
        deleted: dto.deleted ?? false,
        createdBy: dto.createdBy,
        updatedBy: dto.updatedBy,
      },
    });
  }

  async getStore(id: string) {
    const store = await this.prisma.insurerKeyValueStore.findFirst({ where: { id } });
    if (!store) throw new NotFoundException(`Store with ID ${id} not found`);
    return store;
  }

  async updateStore(dto: { id: string } & UpdateInsurerKeyValueStoreDto) {
    const existing = await this.prisma.insurerKeyValueStore.findFirst({ where: { id: dto.id } });
    if (!existing) throw new NotFoundException(`Store with ID ${dto.id} not found`);

    return this.prisma.insurerKeyValueStore.update({
      where: { id: dto.id },
      data: {
        categoryId: dto.categoryId,
        iplId: dto.iplId,
        keyName: dto.keyName,
        insurerValueId: dto.insurerValueId,
        parentKeyId: dto.parentKeyId,
        sortOrder: dto.sortOrder,
        active: dto.active,
        deleted: dto.deleted,
        updatedBy: dto.updatedBy,
      },
    });
  }

  async listStores(page: number, limit: number) {
    const skip = (page - 1) * limit;

    const [items, totalItems] = await Promise.all([
      this.prisma.insurerKeyValueStore.findMany({ skip, take: limit, where: { deleted: false } }),
      this.prisma.insurerKeyValueStore.count({ where: { deleted: false } }),
    ]);

    return { items, totalItems };
  }

  async deleteStore(id: string) {
    const existing = await this.prisma.insurerKeyValueStore.findFirst({ where: { id } });
    if (!existing) throw new NotFoundException(`Store with ID ${id} not found`);

    return this.prisma.insurerKeyValueStore.delete({ where: { id } });
  }
}
