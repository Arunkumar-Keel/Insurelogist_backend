import { Injectable } from '@nestjs/common';
import { ResponseFactory } from '@app/shared';
import { PrismaService } from '../../prisma/prisma.service';
import {
  CreateInsurerMedicalQuestionDto,
  UpdateInsurerMedicalQuestionDto,
  ListInsurerMedicalQuestionsDto,
  LookupInsurerMedicalQuestionDto,
  LookupInsurerMedicalOptionDto,
} from './dto/insurer-medical-question.dto';

const INSURER_QUESTION_INCLUDE = {
  generalMaps: {
    where: { isDeleted: false },
    orderBy: { sortOrder: 'asc' as const },
  },
  optionMaps: {
    where: { isDeleted: false },
    orderBy: { sortOrder: 'asc' as const },
  },
  childLinks: {
    where: { isDeleted: false },
    orderBy: { sortOrder: 'asc' as const },
    include: { child: true },
  },
  parentLinks: {
    where: { isDeleted: false },
    include: { parent: true },
  },
  mappings: {
    where: { isDeleted: false },
    orderBy: { sortOrder: 'asc' as const },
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

function toJsonString(value: any): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  return typeof value === 'string' ? value : JSON.stringify(value);
}

function toIsoString(value: any): string | undefined {
  if (!value) return undefined;
  return value instanceof Date ? value.toISOString() : String(value);
}

function formatLink(link: any) {
  if (!link) return link;
  return {
    ...link,
    condition: toJsonString(link.condition),
    config: toJsonString(link.config),
  };
}

function formatInsurerQuestion(question: any) {
  if (!question) return question;
  const primaryGeneral = question.generalMaps?.find((m: any) => m.isPrimary) || question.generalMaps?.[0];
  return {
    ...question,
    gQuestionId: primaryGeneral?.gQuestionId ?? '',
    config: toJsonString(question.config),
    validation: toJsonString(question.validation),
    createdAt: toIsoString(question.createdAt),
    updatedAt: toIsoString(question.updatedAt),
    effectiveFrom: toIsoString(question.effectiveFrom),
    effectiveTo: toIsoString(question.effectiveTo),
    generalMaps: (question.generalMaps || []).map((m: any) => ({
      ...m,
      transformRule: toJsonString(m.transformRule),
    })),
    childLinks: (question.childLinks || []).map(formatLink),
    parentLinks: (question.parentLinks || []).map(formatLink),
    mappings: (question.mappings || []).map((m: any) => ({
      ...m,
      applicabilityRule: toJsonString(m.applicabilityRule),
      createdAt: toIsoString(m.createdAt),
      updatedAt: toIsoString(m.updatedAt),
    })),
  };
}

@Injectable()
export class InsurerMedicalQuestionsService {
  constructor(private readonly prisma: PrismaService) {}

  private async syncLinks(
    tx: any,
    questionId: string,
    parentLinks?: any[],
    childLinks?: any[],
  ) {
    if (Array.isArray(parentLinks)) {
      await tx.insurerMedicalQuestionLink.updateMany({
        where: { childId: questionId },
        data: { isDeleted: true, isActive: false },
      });
      for (let idx = 0; idx < parentLinks.length; idx++) {
        const l = parentLinks[idx];
        if (!l?.parentId) continue;
        const payload = {
          sortOrder: l.sortOrder ?? idx + 1,
          isMandatory: l.isMandatory ?? false,
          condition: parseJsonField(l.condition),
          config: parseJsonField(l.config),
          scopeOverride: l.scopeOverride || null,
          repeatMode: l.repeatMode || null,
          isActive: l.isActive ?? true,
          isDeleted: false,
        };
        await tx.insurerMedicalQuestionLink.upsert({
          where: { parentId_childId: { parentId: l.parentId, childId: questionId } },
          create: { parentId: l.parentId, childId: questionId, ...payload },
          update: payload,
        });
      }
    }

    if (Array.isArray(childLinks)) {
      await tx.insurerMedicalQuestionLink.updateMany({
        where: { parentId: questionId },
        data: { isDeleted: true, isActive: false },
      });
      for (let idx = 0; idx < childLinks.length; idx++) {
        const l = childLinks[idx];
        if (!l?.childId) continue;
        const payload = {
          sortOrder: l.sortOrder ?? idx + 1,
          isMandatory: l.isMandatory ?? false,
          condition: parseJsonField(l.condition),
          config: parseJsonField(l.config),
          scopeOverride: l.scopeOverride || null,
          repeatMode: l.repeatMode || null,
          isActive: l.isActive ?? true,
          isDeleted: false,
        };
        await tx.insurerMedicalQuestionLink.upsert({
          where: { parentId_childId: { parentId: questionId, childId: l.childId } },
          create: { parentId: questionId, childId: l.childId, ...payload },
          update: payload,
        });
      }
    }
  }

  private async syncOptionMaps(tx: any, questionId: string, optionMaps?: any[]) {
    if (!Array.isArray(optionMaps)) return;
    await tx.insurerOptionMap.updateMany({
      where: { iQuestionId: questionId },
      data: { isDeleted: true, isActive: false },
    });
    for (let idx = 0; idx < optionMaps.length; idx++) {
      const opt = optionMaps[idx];
      if (!opt?.insurerOptionCode) continue;
      const payload = {
        gOptionId: opt.gOptionId || null,
        insurerOptionLabel: opt.insurerOptionLabel || null,
        sortOrder: opt.sortOrder ?? idx + 1,
        isDefault: opt.isDefault ?? false,
        isActive: opt.isActive ?? true,
        isDeleted: false,
      };
      await tx.insurerOptionMap.upsert({
        where: {
          iQuestionId_insurerOptionCode: {
            iQuestionId: questionId,
            insurerOptionCode: opt.insurerOptionCode,
          },
        },
        create: {
          iQuestionId: questionId,
          insurerOptionCode: opt.insurerOptionCode,
          ...payload,
        },
        update: payload,
      });
    }
  }

  async create(dto: CreateInsurerMedicalQuestionDto) {
    const {
      gProductId,
      gSubProductId,
      iPlanVariantId,
      sortOrder = 0,
      scopeKey = 'PROPOSAL',
      applicabilityRule,
      gQuestionId,
      gQuestionIds,
      parentLinks,
      childLinks,
      optionMaps,
      ...questionData
    } = dto;

    const canonicalIds = Array.from(
      new Set([...(gQuestionIds || []), ...(gQuestionId ? [gQuestionId] : [])].filter(Boolean))
    );

    const created = await this.prisma.$transaction(async (tx) => {
      const question = await tx.insurerMedicalQuestion.create({
        data: {
          gInsurerId: questionData.gInsurerId,
          insurerQuestionCode: questionData.insurerQuestionCode,
          insurerQuestionText: questionData.insurerQuestionText || null,
          isMandatory: questionData.isMandatory ?? false,
          isRepeatable: questionData.isRepeatable ?? false,
          validation: parseJsonField(questionData.validation),
          config: parseJsonField(questionData.config),
          version: questionData.version || '1',
          isActive: questionData.isActive ?? true,
        },
      });

      if (canonicalIds.length > 0) {
        await tx.insurerQuestionGeneralMap.createMany({
          data: canonicalIds.map((gid, idx) => ({
            iQuestionId: question.id,
            gQuestionId: gid,
            isPrimary: idx === 0,
            sortOrder: idx + 1,
            isActive: questionData.isActive ?? true,
          })),
        });
      }

      if (gProductId) {
        await tx.insurerMedicalQuestionMap.create({
          data: {
            gProductId,
            gSubProductId: gSubProductId || null,
            iPlanVariantId: iPlanVariantId || null,
            iQuestionId: question.id,
            scopeKey,
            sortOrder,
            applicabilityRule: parseJsonField(applicabilityRule),
            isActive: questionData.isActive ?? true,
          },
        });
      }

      await this.syncLinks(tx, question.id, parentLinks, childLinks);
      await this.syncOptionMaps(tx, question.id, optionMaps);

      return tx.insurerMedicalQuestion.findFirst({
        where: { id: question.id },
        include: INSURER_QUESTION_INCLUDE,
      });
    });

    return formatInsurerQuestion(created);
  }

  async getById(id: string) {
    const question = await this.prisma.insurerMedicalQuestion.findFirst({
      where: { id, isDeleted: false },
      include: INSURER_QUESTION_INCLUDE,
    });
    return formatInsurerQuestion(question);
  }

  async list(filters: ListInsurerMedicalQuestionsDto) {
    const where: any = { isDeleted: false };
    if (filters.isActive !== undefined) where.isActive = filters.isActive;
    if (filters.gInsurerId) where.gInsurerId = filters.gInsurerId;

    const targetGQuestionId = filters.gQuestionId || filters.baseKvsId;
    if (targetGQuestionId) {
      where.generalMaps = {
        some: {
          gQuestionId: targetGQuestionId,
          isDeleted: false,
        },
      };
    }

    if (filters.gProductId || filters.gSubProductId || filters.iPlanVariantId || filters.scopeKey) {
      where.mappings = {
        some: {
          isDeleted: false,
          ...(filters.isActive !== undefined ? { isActive: filters.isActive } : {}),
          ...(filters.gProductId ? { gProductId: filters.gProductId } : {}),
          ...(filters.gSubProductId ? { gSubProductId: filters.gSubProductId } : {}),
          ...(filters.iPlanVariantId
            ? { OR: [{ iPlanVariantId: filters.iPlanVariantId }, { iPlanVariantId: null }] }
            : {}),
          ...(filters.scopeKey ? { scopeKey: filters.scopeKey } : {}),
        },
      };
    }

    const fetchAll = filters.fetchAll === true || (filters.fetchAll as any) === 'true';
    const page = filters.page || 1;
    const limit = filters.limit || 50;
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.prisma.insurerMedicalQuestion.findMany({
        where,
        include: INSURER_QUESTION_INCLUDE,
        ...(fetchAll ? {} : { skip, take: limit }),
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      }),
      this.prisma.insurerMedicalQuestion.count({ where }),
    ]);

    const formatted = items.map(formatInsurerQuestion).sort((a, b) => {
      const sa = a.mappings?.[0]?.sortOrder ?? Number.MAX_SAFE_INTEGER;
      const sb = b.mappings?.[0]?.sortOrder ?? Number.MAX_SAFE_INTEGER;
      return sa - sb;
    });

    return {
      items: formatted,
      total,
      currentPage: fetchAll ? 1 : page,
      totalPages: fetchAll ? 1 : Math.ceil(total / limit),
    };
  }

  async update(id: string, dto: UpdateInsurerMedicalQuestionDto) {
    const {
      gProductId,
      gSubProductId,
      iPlanVariantId,
      sortOrder,
      scopeKey,
      applicabilityRule,
      gQuestionId,
      gQuestionIds,
      parentLinks,
      childLinks,
      optionMaps,
      id: _id,
      ...rest
    } = dto;

    const updateData: any = { ...rest };
    if (updateData.config !== undefined) updateData.config = parseJsonField(updateData.config);
    if (updateData.validation !== undefined) updateData.validation = parseJsonField(updateData.validation);

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.insurerMedicalQuestion.update({
        where: { id },
        data: updateData,
      });

      if (gQuestionId !== undefined || gQuestionIds !== undefined) {
        const canonicalIds = Array.from(
          new Set([...(gQuestionIds || []), ...(gQuestionId ? [gQuestionId] : [])].filter(Boolean))
        );
        await tx.insurerQuestionGeneralMap.updateMany({
          where: { iQuestionId: id },
          data: { isDeleted: true, isActive: false },
        });
        for (let idx = 0; idx < canonicalIds.length; idx++) {
          const gid = canonicalIds[idx];
          await tx.insurerQuestionGeneralMap.upsert({
            where: { iQuestionId_gQuestionId: { iQuestionId: id, gQuestionId: gid } },
            create: { iQuestionId: id, gQuestionId: gid, isPrimary: idx === 0, sortOrder: idx + 1 },
            update: { isDeleted: false, isActive: true, isPrimary: idx === 0, sortOrder: idx + 1 },
          });
        }
      }

      await this.syncLinks(tx, id, parentLinks, childLinks);
      await this.syncOptionMaps(tx, id, optionMaps);

      return tx.insurerMedicalQuestion.findFirst({
        where: { id },
        include: INSURER_QUESTION_INCLUDE,
      });
    });

    return formatInsurerQuestion(updated);
  }

  async delete(id: string) {
    return this.prisma.insurerMedicalQuestion.update({
      where: { id },
      data: { isDeleted: true, isActive: false },
    });
  }

  /**
   * Flat lookup for orchestration field mapping (MASTER_TABLE_LOOKUP / buildDiseaseList).
   * Resolves a canonical gQuestionId (or baseKvsId) to its insurerQuestionCode.
   */
  async lookupQuestionByGeneralId(filters: LookupInsurerMedicalQuestionDto) {
    const targetGQuestionId = filters.gQuestionId || filters.baseKvsId;
    if (!targetGQuestionId && !filters.iQuestionId && !filters.insurerQuestionCode) {
      ResponseFactory.notFound('Missing gQuestionId, iQuestionId, or insurerQuestionCode for medical question lookup');
    }

    const where: any = {
      isDeleted: false,
      isActive: filters.isActive ?? true,
    };
    if (filters.gInsurerId) where.gInsurerId = filters.gInsurerId;
    if (filters.iQuestionId) where.id = filters.iQuestionId;
    if (filters.insurerQuestionCode) where.insurerQuestionCode = filters.insurerQuestionCode;

    if (targetGQuestionId) {
      where.OR = [
        { id: targetGQuestionId },
        { generalMaps: { some: { gQuestionId: targetGQuestionId, isDeleted: false, isActive: true } } },
      ];
    }

    if (filters.gProductId || filters.gSubProductId || filters.iPlanVariantId || filters.scopeKey) {
      where.mappings = {
        some: {
          isDeleted: false,
          isActive: true,
          ...(filters.gProductId ? { gProductId: filters.gProductId } : {}),
          ...(filters.gSubProductId ? { gSubProductId: filters.gSubProductId } : {}),
          ...(filters.iPlanVariantId ? { iPlanVariantId: filters.iPlanVariantId } : {}),
          ...(filters.scopeKey ? { scopeKey: filters.scopeKey } : {}),
        },
      };
    }

    const candidates = await this.prisma.insurerMedicalQuestion.findMany({
      where,
      include: {
        generalMaps: {
          where: { isDeleted: false, isActive: true },
          orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }],
        },
      },
      orderBy: { createdAt: 'asc' },
      take: 20,
    });

    if (candidates.length === 0) {
      ResponseFactory.notFound(
        `Insurer medical question not found for gInsurerId=${filters.gInsurerId ?? '*'}, gQuestionId=${targetGQuestionId ?? '*'}`
      );
    }

    const getMatchingMap = (q: (typeof candidates)[number]) =>
      (targetGQuestionId ? q.generalMaps.find((m) => m.gQuestionId === targetGQuestionId) : undefined) ||
      q.generalMaps[0];

    candidates.sort((a, b) => {
      const ma = getMatchingMap(a);
      const mb = getMatchingMap(b);
      const pa = ma?.isPrimary ? 0 : 1;
      const pb = mb?.isPrimary ? 0 : 1;
      if (pa !== pb) return pa - pb;
      return (ma?.sortOrder ?? 0) - (mb?.sortOrder ?? 0);
    });

    const best = candidates[0];
    const matchedMap = getMatchingMap(best);

    return {
      id: best.id,
      iQuestionId: best.id,
      gInsurerId: best.gInsurerId,
      gQuestionId: matchedMap?.gQuestionId ?? '',
      code: best.insurerQuestionCode,
      insurerQuestionCode: best.insurerQuestionCode,
      insurerQuestionText: best.insurerQuestionText ?? '',
      isMandatory: best.isMandatory,
      isRepeatable: best.isRepeatable,
      version: best.version,
      config: toJsonString(best.config) ?? '',
    };
  }

  /**
   * Flat lookup for orchestration field mapping (MASTER_TABLE_LOOKUP).
   * Resolves a canonical gOptionId (or option UUID) to its insurerOptionCode.
   */
  async lookupOptionByGeneralId(filters: LookupInsurerMedicalOptionDto) {
    const targetOptionId = filters.gOptionId || filters.baseKvsId;
    if (!targetOptionId) {
      ResponseFactory.notFound('Missing gOptionId or baseKvsId for medical option lookup');
    }

    const questionWhere: any = {
      isDeleted: false,
      isActive: true,
    };
    if (filters.gInsurerId) questionWhere.gInsurerId = filters.gInsurerId;
    if (filters.insurerQuestionCode) questionWhere.insurerQuestionCode = filters.insurerQuestionCode;
    if (filters.gQuestionId) {
      questionWhere.generalMaps = {
        some: { gQuestionId: filters.gQuestionId, isDeleted: false, isActive: true },
      };
    }
    if (filters.gProductId || filters.gSubProductId || filters.iPlanVariantId) {
      questionWhere.mappings = {
        some: {
          isDeleted: false,
          isActive: true,
          ...(filters.gProductId ? { gProductId: filters.gProductId } : {}),
          ...(filters.gSubProductId ? { gSubProductId: filters.gSubProductId } : {}),
          ...(filters.iPlanVariantId
            ? { OR: [{ iPlanVariantId: filters.iPlanVariantId }, { iPlanVariantId: null }] }
            : {}),
        },
      };
    }

    const option = await this.prisma.insurerOptionMap.findFirst({
      where: {
        isDeleted: false,
        isActive: filters.isActive ?? true,
        OR: [{ gOptionId: targetOptionId }, { id: targetOptionId }],
        ...(filters.iQuestionId ? { iQuestionId: filters.iQuestionId } : {}),
        insurerQuestion: questionWhere,
      },
      include: {
        insurerQuestion: {
          select: { id: true, gInsurerId: true, insurerQuestionCode: true },
        },
      },
      orderBy: { sortOrder: 'asc' },
    });

    if (!option) {
      ResponseFactory.notFound(
        `Insurer medical option not found for gInsurerId=${filters.gInsurerId ?? '*'}, gOptionId=${targetOptionId}`
      );
    }

    return {
      id: option.id,
      iQuestionId: option.iQuestionId,
      gInsurerId: option.insurerQuestion.gInsurerId,
      gOptionId: option.gOptionId ?? '',
      code: option.insurerOptionCode,
      insurerOptionCode: option.insurerOptionCode,
      insurerOptionLabel: option.insurerOptionLabel ?? '',
      isDefault: option.isDefault,
      insurerQuestionCode: option.insurerQuestion.insurerQuestionCode,
    };
  }
}
