import { Injectable } from '@nestjs/common';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { GeneralMedicalQuestion } from './interface/general-medical-question.interface';

@Injectable()
export class GeneralMedicalQuestionsService {
  constructor(private readonly repo: RepositoryService) {}

  async create(data: any) {
    return this.repo.create<GeneralMedicalQuestion, Partial<GeneralMedicalQuestion>>(
      'generalMedicalQuestion',
      {
        parentId: data.parentId || null,
        title: data.title,
        description: data.description || null,
        questionType: data.questionType,
        dataType: data.dataType,
        config: data.config ? (typeof data.config === 'string' ? JSON.parse(data.config) : data.config) : null,
        isActive: data.isActive ?? true,
      }
    );
  }

  async getById(id: string) {
    return this.repo.findFirst<GeneralMedicalQuestion>(
      'generalMedicalQuestion',
      { id, isDeleted: false },
      undefined,
      {
        children: { where: { isDeleted: false } },
        parent: true,
      }
    );
  }

  async list(filters: any) {
    const where: any = { isDeleted: false };
    if (filters.isActive !== undefined) where.isActive = filters.isActive;
    if (filters.parentId !== undefined) where.parentId = filters.parentId;
    if (filters.rootOnly) where.parentId = null;
    if (filters.searchTerm) {
      where.title = { contains: filters.searchTerm, mode: 'insensitive' };
    }

    const page = filters.page || 1;
    const limit = filters.limit || 50;
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.repo.findAll<GeneralMedicalQuestion>(
        'generalMedicalQuestion',
        {
          where,
          include: { children: { where: { isDeleted: false } } },
          orderBy: { createdAt: 'asc' },
          take: limit,
          skip,
        }
      ),
      this.repo.count<GeneralMedicalQuestion>('generalMedicalQuestion', where),
    ]);

    return {
      items,
      total,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async update(id: string, data: any) {
    const updateData: any = { ...data };
    delete updateData.id;
    if (updateData.config && typeof updateData.config === 'string') {
      updateData.config = JSON.parse(updateData.config);
    }
    return this.repo.update<GeneralMedicalQuestion, Partial<GeneralMedicalQuestion>>(
      'generalMedicalQuestion',
      { id },
      updateData
    );
  }

  async delete(id: string) {
    return this.repo.update<GeneralMedicalQuestion, Partial<GeneralMedicalQuestion>>(
      'generalMedicalQuestion',
      { id },
      { isDeleted: true, isActive: false }
    );
  }
}
