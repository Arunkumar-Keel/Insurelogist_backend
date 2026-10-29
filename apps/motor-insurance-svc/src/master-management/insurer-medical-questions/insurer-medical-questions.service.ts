import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerMedicalQuestionDto, UpdateInsurerMedicalQuestionDto, ListInsurerMedicalQuestionsDto } from './dto/insurer-medical-question.dto';
import { InsurerMedicalQuestion } from './interface/insurer-medical-question.interface';

@Injectable()
export class InsurerMedicalQuestionsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateInsurerMedicalQuestionDto) {
    const { gProductId, gSubProductId, iPlanVariantId, sortOrder = 0, ...questionData } = dto;

    return this.prisma.$transaction(async (tx) => {
      const question = await tx.insurerMedicalQuestion.create({
        data: {
          gInsurerId: questionData.gInsurerId,
          gQuestionId: questionData.gQuestionId,
          insurerQuestionCode: questionData.insurerQuestionCode,
          insurerQuestionText: questionData.insurerQuestionText || null,
          isMandatory: questionData.isMandatory ?? false,
          config: questionData.config ? (typeof questionData.config === 'string' ? JSON.parse(questionData.config) : questionData.config) : null,
          isActive: questionData.isActive ?? true,
        },
      });

      if (gProductId) {
        await tx.insurerMedicalQuestionMap.create({
          data: {
            gProductId,
            gSubProductId: gSubProductId || null,
            iPlanVariantId: iPlanVariantId || null,
            iQuestionId: question.id,
            sortOrder,
            isActive: questionData.isActive ?? true,
          },
        });
      }

      return question;
    });
  }

  async getById(id: string) {
    return this.prisma.insurerMedicalQuestion.findFirst({
      where: { id, isDeleted: false },
      include: {
        mappings: {
          where: { isDeleted: false },
        },
      },
    });
  }

  async list(filters: ListInsurerMedicalQuestionsDto) {
    const where: any = { isDeleted: false };
    if (filters.isActive !== undefined) where.isActive = filters.isActive;
    if (filters.gInsurerId) where.gInsurerId = filters.gInsurerId;
    if (filters.gQuestionId) {
      where.gQuestionId = filters.gQuestionId;
    } else if (filters.baseKvsId) {
      where.gQuestionId = filters.baseKvsId;
    }

    if (filters.gProductId) {
      where.mappings = {
        some: {
          gProductId: filters.gProductId,
          isDeleted: false,
          ...(filters.gSubProductId ? { gSubProductId: filters.gSubProductId } : {}),
        },
      };
    }

    const page = filters.page || 1;
    const limit = filters.limit || 50;
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.prisma.insurerMedicalQuestion.findMany({
        where,
        include: {
          mappings: {
            where: { isDeleted: false },
            orderBy: { sortOrder: 'asc' },
          },
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.insurerMedicalQuestion.count({ where }),
    ]);

    return {
      items,
      total,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
    };
  }

  async update(id: string, dto: UpdateInsurerMedicalQuestionDto) {
    const { gProductId, gSubProductId, iPlanVariantId, sortOrder, id: _id, ...updateData } = dto;

    if (updateData.config && typeof updateData.config === 'string') {
      updateData.config = JSON.parse(updateData.config);
    }

    return this.prisma.insurerMedicalQuestion.update({
      where: { id },
      data: updateData,
    });
  }

  async delete(id: string) {
    return this.prisma.insurerMedicalQuestion.update({
      where: { id },
      data: { isDeleted: true, isActive: false },
    });
  }
}
