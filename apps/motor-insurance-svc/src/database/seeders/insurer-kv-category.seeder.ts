import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { BaseSeeder } from '../../../../../libs/shared/src/database/seeders/base-seeder.abstract';

interface InsurerKeyValueCategoryData {
  gInsurerId?: string | null;
  categoryName: string;
  code : string;
  description?: string | null;
  createdBy?: string;
  isActive?: boolean;
  isDeleted?: boolean;
}

@Injectable()
export class KvCategoryInsurerSeeder extends BaseSeeder<InsurerKeyValueCategoryData> {
  protected entityName = 'InsurerKeyValueCategory';

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  /**
   * Seed data for insurer key value categories
   */
  protected getData(): InsurerKeyValueCategoryData[] {
    return [
      {
        gInsurerId: null,
        categoryName: 'Location',
        code : '973b839c-de81-46e5-b731-873e2cd6dbd8',
        description: 'Contains country, state, and city data',
        createdBy: 'system',
      },
      {
        gInsurerId: null,
        categoryName: 'Financial',
        code : '973b839c-de81-46e5-b731-873e2cd6dbd8',
        description: 'Contains financial-related attributes',
        createdBy: 'system',
      },
      {
        gInsurerId: null,
        categoryName: 'System',
        code : '973b839c-de81-46e5-b731-873e2cd6dbd8',
        description: 'Contains system configuration-related key values',
        createdBy: 'system',
      },
      {
        gInsurerId: null,
        categoryName: 'Document',
        code : '973b839c-de81-46e5-b731-873e2cd6dbd8',
        description: 'Stores document types and related references',
        createdBy: 'system',
      },
      {
        gInsurerId: null,
        categoryName: 'User',
        code :'973b839c-de81-46e5-b731-873e2cd6dbd8',
        description: 'Contains user-related attributes like gender, status, etc.',
        createdBy: 'system',
      },
    ];
  }

  /**
   * Check if a category already exists
   */
  protected async exists(item: InsurerKeyValueCategoryData): Promise<boolean> {
    const existing = await this.prisma.insurerKeyValueCategory.findFirst({
      where: {
        gInsurerId: item.gInsurerId ?? null,
        categoryName: item.categoryName,
        isDeleted: false,
      },
    });
    return !!existing;
  }

  /**
   * Create a new category
   */
  protected async create(item: InsurerKeyValueCategoryData): Promise<void> {
    await this.prisma.insurerKeyValueCategory.create({
      data: {
        gInsurerId: item.gInsurerId ?? null,
        categoryName: item.categoryName,
        code : item.code,
        description: item.description ?? null,
        isActive: item.isActive ?? true,
        isDeleted: item.isDeleted ?? false,
        createdBy: item.createdBy ?? 'system',
      },
    });
  }

  /**
   * Update category details if already exists
   */
  protected async update(item: InsurerKeyValueCategoryData): Promise<void> {
    await this.prisma.insurerKeyValueCategory.updateMany({
      where: {
        gInsurerId: item.gInsurerId ?? null,
        categoryName: item.categoryName,
        isDeleted: false,
      },
      data: {
        description: item.description ?? null,
        isActive: item.isActive ?? true,
        updatedBy: 'system',
      },
    });
  }

  /**
   * Soft delete all categories defined in this seeder
   */
  protected async deleteAll(): Promise<void> {
    const data = this.getData();
    const categoryNames = data.map((d) => d.categoryName);

    await this.prisma.insurerKeyValueCategory.updateMany({
      where: {
        categoryName: { in: categoryNames },
        isDeleted: false,
      },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
        deletedBy: 'system',
      },
    });
  }
}
