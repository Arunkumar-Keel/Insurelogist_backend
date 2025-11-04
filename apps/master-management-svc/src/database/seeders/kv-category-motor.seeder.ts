import { Injectable } from '@nestjs/common';
import { BaseSeeder } from '../../../../../libs/shared/src/database/seeders/base-seeder.abstract';
import { PrismaService } from '../../prisma/prisma.service';

interface MotorKeyValueCategoryData {
  categoryName: string;
  code: string;
  description?: string;
  isActive?: boolean;
  createdBy?: string;
}

@Injectable()
export class KvCategoryMotorSeeder extends BaseSeeder<MotorKeyValueCategoryData> {
  protected entityName = 'MotorKeyValueCategory';

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  protected getData(): MotorKeyValueCategoryData[] {
    return [
      {
        categoryName: 'Vehicle',
        code: 'VL',
        description: 'Contains motor vehicle-related configurations',
        isActive: true,
        createdBy: 'system',
      },
      {
        categoryName: 'Policy',
        code: 'PY',
        description: 'Contains policy-related categories and references',
        isActive: true,
        createdBy: 'system',
      },
      {
        categoryName: 'Claim',
        code: 'CL',
        description: 'Contains claim-related information categories',
        isActive: true,
        createdBy: 'system',
      },
      {
        categoryName: 'Document',
        code: 'DT',
        description: 'Contains document types related to motor processes',
        isActive: true,
        createdBy: 'system',
      },
      {
        categoryName: 'Miscellaneous',
        code: 'ML',
        description: 'General category for other key-value data',
        isActive: true,
        createdBy: 'system',
      },
    ];
  }

  /**
   * Check if category already exists
   */
  protected async exists(item: MotorKeyValueCategoryData): Promise<boolean> {
    const existing = await this.prisma.motorKeyValueCategory.findFirst({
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
  protected async create(item: MotorKeyValueCategoryData): Promise<void> {
    await this.prisma.motorKeyValueCategory.create({
      data: {
        categoryName: item.categoryName,
        code: item.code,
        description: item.description,
        isActive: item.isActive ?? true,
        createdBy: item.createdBy ?? 'system',
      },
    });
  }

  /**
   * Update category details if already exists
   */
  protected async update(item: MotorKeyValueCategoryData): Promise<void> {
    await this.prisma.motorKeyValueCategory.updateMany({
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
   * Soft delete all categories defined in this seeder
   */
  protected async deleteAll(): Promise<void> {
    const data = await this.getData();
    const categoryNames = data.map((d) => d.categoryName);

    await this.prisma.motorKeyValueCategory.updateMany({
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
