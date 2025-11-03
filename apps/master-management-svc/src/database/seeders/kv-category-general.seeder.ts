import { BaseSeeder } from '../../../../../libs/shared/src/database/seeders/base-seeder.abstract';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

interface GeneralKeyValueCategoryData {
  categoryName: string;
  code:string;
  description?: string;
  isActive?: boolean;
  createdBy?: string;
}

@Injectable()
export class KvCategoryGeneralSeeder extends BaseSeeder<GeneralKeyValueCategoryData> {
  protected entityName = 'GeneralKeyValueCategory';

  constructor(private readonly prisma: PrismaService) {
    super();
  }


  protected getData(): GeneralKeyValueCategoryData[] {
    return [
      {
        categoryName: 'Location',
        code:'LO',
        description: 'Contains country, state, and city data',
        isActive: true,
        createdBy: 'system',
      },
      {
        categoryName: 'Financial',
         code:'FN',
        description: 'Contains currency and financial-related data',
        isActive: true,
        createdBy: 'system',
      },
      {
        categoryName: 'System',
        code:'SM',
        description: 'Contains general system-level configurations like languages',
        isActive: true,
        createdBy: 'system',
      },
      {
        categoryName: 'Document',
        code:'DT',
        description: 'Stores document types and related references',
        isActive: true,
        createdBy: 'system',
      },
      {
        categoryName: 'User',
        code:'UR',
        description: 'Contains user-related attributes like gender, status, etc.',
        isActive: true,
        createdBy: 'system',
      },
    ];
  }

  /**
   * Check if a category already exists
   */
  protected async exists(item: GeneralKeyValueCategoryData): Promise<boolean> {
    const existing = await this.prisma.generalKeyValueCategory.findFirst({
      where: {
        categoryName: item.categoryName,
        isDeleted: false,
      },
    });
    return !!existing;
  }

  /**
   * Create a new category
   */
  protected async create(item: GeneralKeyValueCategoryData): Promise<void> {
    await this.prisma.generalKeyValueCategory.create({
      data: {
        categoryName: item.categoryName,
        code:item.code,
        description: item.description,
        isActive: item.isActive ?? true,
        createdBy: item.createdBy ?? 'system',
      },
    });
  }

  /**
   * Update category details if already exists
   */
  protected async update(item: GeneralKeyValueCategoryData): Promise<void> {
    await this.prisma.generalKeyValueCategory.updateMany({
      where: {
        categoryName: item.categoryName,
        isDeleted: false,
      },
      data: {
        description: item.description,
        isActive: item.isActive ?? true,
        updatedBy: 'system',
      },
    });
  }

  /**
   * Delete all categories defined in this seeder
   */
  protected async deleteAll(): Promise<void> {
    const data = await this.getData();
    const categoryNames = data.map(d => d.categoryName);

    await this.prisma.generalKeyValueCategory.updateMany({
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
