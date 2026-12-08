import { Injectable } from '@nestjs/common';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { GeneralMedicalQuestion } from './interface/general-medical-question.interface';

const QUESTION_INCLUDE = {
  options: { where: { isDeleted: false }, orderBy: { sortOrder: 'asc' as const } },
  childMaps: {
    where: { isDeleted: false },
    orderBy: { sortOrder: 'asc' as const },
    include: { child: true },
  },
  parentMaps: {
    where: { isDeleted: false },
    include: { parent: true },
  },
};

function parseJsonField(value: any) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value === 'string') {
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }
  return value;
}

function normalizeQuestionType(questionType?: string, dataType?: string): string | undefined {
  if (!questionType) return undefined;
  if (questionType === 'YES_NO') return 'BOOLEAN';
  if (questionType === 'SELECT') return 'SINGLE_CHOICE';
  if (questionType === 'INPUT') {
    if (dataType === 'NUMBER') return 'NUMBER';
    if (dataType === 'DATE') return 'DATE';
    return 'TEXT';
  }
  return questionType;
}

function toQuestionCode(title: string): string {
  return title
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60);
}

function toJsonString(value: any): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  return typeof value === 'string' ? value : JSON.stringify(value);
}

function toIsoString(value: any): string | undefined {
  if (!value) return undefined;
  return value instanceof Date ? value.toISOString() : String(value);
}

function formatBaseQuestion(q: any) {
  return {
    ...q,
    config: toJsonString(q.config),
    validation: toJsonString(q.validation),
    applicabilityRule: toJsonString(q.applicabilityRule),
    createdAt: toIsoString(q.createdAt),
    updatedAt: toIsoString(q.updatedAt),
  };
}

function formatQuestionResponse(q: any): any {
  if (!q) return q;
  return {
    ...formatBaseQuestion(q),
    parentId: q.parentMaps?.[0]?.parentId ?? null,
    childMaps: (q.childMaps || []).map((l: any) => ({
      ...l,
      condition: toJsonString(l.condition),
      config: toJsonString(l.config),
      child: l.child ? formatBaseQuestion(l.child) : undefined,
    })),
    parentMaps: (q.parentMaps || []).map((l: any) => ({
      ...l,
      condition: toJsonString(l.condition),
      config: toJsonString(l.config),
      parent: l.parent ? formatBaseQuestion(l.parent) : undefined,
    })),
    children: (q.childMaps || [])
      .map((l: any) => (l.child ? formatBaseQuestion(l.child) : null))
      .filter(Boolean),
  };
}

@Injectable()
export class GeneralMedicalQuestionsService {
  constructor(private readonly repo: RepositoryService) {}

  async create(data: any) {
    const parentIds: string[] = Array.from(
      new Set([
        ...(Array.isArray(data.parentIds) ? data.parentIds : []),
        ...(data.parentId ? [data.parentId] : []),
      ].filter(Boolean))
    );

    const created = await this.repo.create<GeneralMedicalQuestion, any>(
      'generalMedicalQuestion',
      {
        code: data.code || `${toQuestionCode(data.title)}_${Date.now().toString().slice(-4)}`,
        title: data.title,
        description: data.description || null,
        category: data.category || 'MEDICAL',
        scope: data.scope || 'INSURED',
        questionType: normalizeQuestionType(data.questionType, data.dataType) || 'BOOLEAN',
        dataType: data.dataType || 'BOOLEAN',
        isRepeatable: data.isRepeatable ?? false,
        validation: parseJsonField(data.validation),
        applicabilityRule: parseJsonField(data.applicabilityRule),
        config: parseJsonField(data.config),
        version: data.version || '1',
        isActive: data.isActive ?? true,
        ...(parentIds.length > 0
          ? {
              parentMaps: {
                create: parentIds.map((pid, idx) => ({
                  parentId: pid,
                  sortOrder: idx + 1,
                  condition: { eq: true },
                })),
              },
            }
          : {}),
      }
    );

    return this.getById(created.id);
  }

  async getById(id: string) {
    const question = await this.repo.findFirst<GeneralMedicalQuestion>(
      'generalMedicalQuestion',
      { id, isDeleted: false },
      undefined,
      QUESTION_INCLUDE
    );
    return formatQuestionResponse(question);
  }

  async list(filters: any) {
    const where: any = { isDeleted: false };
    if (filters.isActive !== undefined) where.isActive = filters.isActive;
    if (filters.category) where.category = filters.category;
    if (filters.scope) where.scope = filters.scope;
    if (filters.parentId !== undefined) {
      where.parentMaps = { some: { parentId: filters.parentId, isDeleted: false } };
    } else if (filters.rootOnly) {
      where.parentMaps = { none: { isDeleted: false } };
    }
    if (filters.searchTerm) {
      where.title = { contains: filters.searchTerm, mode: 'insensitive' };
    }

    const fetchAll = filters.fetchAll === true || filters.fetchAll === 'true';
    const page = filters.page || 1;
    const limit = filters.limit || 50;
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.repo.findAll<GeneralMedicalQuestion>(
        'generalMedicalQuestion',
        {
          where,
          include: QUESTION_INCLUDE,
          orderBy: { createdAt: 'asc' },
          ...(fetchAll ? {} : { take: limit, skip }),
        }
      ),
      this.repo.count<GeneralMedicalQuestion>('generalMedicalQuestion', where),
    ]);

    return {
      items: items.map(formatQuestionResponse),
      total,
      currentPage: fetchAll ? 1 : page,
      totalPages: fetchAll ? 1 : Math.ceil(total / limit),
    };
  }

  async update(id: string, data: any) {
    const { id: _id, parentId, parentIds, ...rest } = data;
    const updateData: any = { ...rest };
    if (updateData.questionType !== undefined) {
      updateData.questionType = normalizeQuestionType(updateData.questionType, updateData.dataType);
    }
    if (updateData.config !== undefined) updateData.config = parseJsonField(updateData.config);
    if (updateData.validation !== undefined) updateData.validation = parseJsonField(updateData.validation);
    if (updateData.applicabilityRule !== undefined) {
      updateData.applicabilityRule = parseJsonField(updateData.applicabilityRule);
    }

    const updated = await this.repo.update<GeneralMedicalQuestion, any>(
      'generalMedicalQuestion',
      { id },
      updateData
    );
    return this.getById(updated.id);
  }

  async delete(id: string) {
    return this.repo.update<GeneralMedicalQuestion, Partial<GeneralMedicalQuestion>>(
      'generalMedicalQuestion',
      { id },
      { isDeleted: true, isActive: false }
    );
  }
}
