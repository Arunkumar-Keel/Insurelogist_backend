import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class GeneralMasterService {
  constructor(private readonly prisma: PrismaService) {}

  async listGeneralFeatureMaster(filters: {
    page?: number;
    limit?: number;
    gProductId?: string;
    categoryId?: string;
    isActive?: boolean;
    isDeleted?: boolean;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    const page = filters.page && filters.page > 0 ? filters.page : 1;
    const limit = filters.limit && filters.limit > 0 ? filters.limit : 1000;

    const where: any = {
      ...(filters.gProductId ? { gProductId: filters.gProductId } : {}),
      ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
      ...(filters.isActive !== undefined ? { isActive: filters.isActive } : { isActive: true }),
      ...(filters.isDeleted !== undefined ? { isDeleted: filters.isDeleted } : { isDeleted: false }),
    };

    const sortBy = filters.sortBy || 'defaultOrder';
    const sortOrder = filters.sortOrder || 'asc';

    const items = await this.prisma.generalFeatureMaster.findMany({
      where,
      include: { category: true },
      orderBy: { [sortBy]: sortOrder },
      skip: (page - 1) * limit,
      take: limit,
    });

    const totalItems = await this.prisma.generalFeatureMaster.count({ where });

    return {
      items: items.map((f: any) => ({
        id: f.id,
        gProductId: f.gProductId,
        categoryId: f.categoryId,
        featureKey: f.featureKey,
        featureName: f.featureName,
        defaultScore: f.defaultScore,
        defaultOrder: f.defaultOrder,
        isActive: f.isActive,
        category: f.category ? {
          id: f.category.id,
          gProductId: f.category.gProductId,
          categoryKey: f.category.categoryKey,
          categoryName: f.category.categoryName,
          sortOrder: f.category.sortOrder,
        } : null,
      })),
      totalItems,
      currentPage: page,
      totalPages: Math.ceil(totalItems / limit),
    };
  }
}
