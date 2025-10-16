import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateInsurerKeyValueCategoryDto, UpdateInsurerKeyValueCategoryDto } from '../model/dtos/insurer-key-value-cat.dto';
import { handlePrismaError } from '@app/shared/helpers/prisma-error.helper';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js/build/src';


@Injectable()
export class InsurerKeyValueCategoryService {
  constructor(private readonly prisma: PrismaService) { }

  async createCategory(dto: CreateInsurerKeyValueCategoryDto ) {
    try {
      return await this.prisma.$transaction(async (tx) => {
        const newCategory = await tx.insurerKeyValueCategory.create({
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

        if (dto.parentCategoryId) {
          if (dto.parentCategoryId === newCategory.id) {
            throw new RpcException({
              code: status.INVALID_ARGUMENT,
              message: 'A category cannot be its own parent.',
            });
          }

          const parentExists = await tx.insurerKeyValueCategory.findFirst({
            where: { id: dto.parentCategoryId, deleted: false },
          });
          if (!parentExists) {
            throw new RpcException({
              code: status.NOT_FOUND,
              message: `Parent category not found for ID ${dto.parentCategoryId}`,
            });
          }

          const result = await tx.$queryRawUnsafe<{ exists: boolean }[]>(`
  WITH RECURSIVE descendants AS (
    SELECT "child_category_id"
    FROM "motor_category_relation"
    WHERE "parent_category_id" = '${newCategory.id}'
    UNION
    SELECT icr."child_category_id"
    FROM "motor_category_relation" icr
    INNER JOIN descendants d ON icr."parent_category_id" = d."child_category_id"
  )
  SELECT EXISTS (
    SELECT 1 FROM descendants WHERE "child_category_id" = '${dto.parentCategoryId}'
  ) AS "exists";
`);


          if (result[0]?.exists) {
            throw new RpcException({
              code: status.INVALID_ARGUMENT,
              message: 'Circular relationship detected. Parent cannot be a descendant of this category.',
            });
          }

          await tx.insurerCategoryRelation.create({
            data: {
              childCategoryId: newCategory.id,
              parentCategoryId: dto.parentCategoryId,
              active: true,
            },
          });
        }

        return newCategory;
      });
    } catch (err: any) {
      handlePrismaError(err, 'Insurer Key Value Category');
    }
  }



  async getCategory(id: string) {
    const category = await this.prisma.insurerKeyValueCategory.findUnique({
      where: { id },
    });
    if (!category) throw new NotFoundException(`Category with ID ${id} not found`);
    return category;
  }

 async updateCategory(dto: UpdateInsurerKeyValueCategoryDto) {
  const { id, parentCategoryId, ...updateData } = dto;

  return this.prisma.$transaction(async (tx) => {
    const existingCategory = await tx.insurerKeyValueCategory.findFirst({
      where: { id, deleted: false },
    });
    if (!existingCategory) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }

    if (parentCategoryId) {
      if (parentCategoryId === id) {
        throw new BadRequestException('A category cannot be its own parent.');
      }

      const parentExists = await tx.insurerKeyValueCategory.findFirst({
        where: { id: parentCategoryId, deleted: false },
      });
      if (!parentExists) {
        throw new NotFoundException(`Parent category not found for ID ${parentCategoryId}`);
      }

      const result = await tx.$queryRawUnsafe<{ exists: boolean }[]>(`
        WITH RECURSIVE descendants AS (
          SELECT "child_category_id"
          FROM "motor_category_relation"
          WHERE "parent_category_id" = '${id}'
          UNION
          SELECT icr."child_category_id"
          FROM "motor_category_relation" icr
          INNER JOIN descendants d ON icr."parent_category_id" = d."child_category_id"
        )
        SELECT EXISTS (
          SELECT 1 FROM descendants WHERE "child_category_id" = '${parentCategoryId}'
        ) AS "exists";
      `);

      if (result[0]?.exists) {
        throw new BadRequestException(
          'Circular relationship detected. The new parent is already a descendant of this category.'
        );
      }

      const existingRelation = await tx.insurerCategoryRelation.findFirst({
        where: { childCategoryId: id, active: true },
      });

      if (existingRelation) {
        await tx.insurerCategoryRelation.update({
          where: { id: existingRelation.id },
          data: { parentCategoryId },
        });
      } else {
        await tx.insurerCategoryRelation.create({
          data: {
            childCategoryId: id,
            parentCategoryId,
            active: true,
          },
        });
      }
    }

    const updatedCategory = await tx.insurerKeyValueCategory.update({
      where: { id },
      data: {
        ...updateData,
      },
    });

    return updatedCategory;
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

 

async deleteCategory(ids: string[] | string) {
  const idArray = Array.isArray(ids) ? ids : [ids];

  const existingCategories = await this.prisma.insurerKeyValueCategory.findMany({
    where: {
      id: { in: idArray },
      deleted: false,
    },
  });

  const foundIds = existingCategories.map((cat) => cat.id);
  const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

  if (notFoundIds.length > 0) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `Insurer Key Value Category with IDs ${notFoundIds.join(', ')} not found or already deleted`,
    });
  }

  const mappedStores = await this.prisma.insurerKeyValueStore.findMany({
    where: {
      categoryId: { in: foundIds },
      deleted: false,
    },
    select: { categoryId: true },
  });

  if (mappedStores.length > 0) {
    const mappedIds = [...new Set(mappedStores.map((s) => s.categoryId))];
    throw new RpcException({
      code: status.FAILED_PRECONDITION,
      message: `Cannot delete categories with IDs ${mappedIds.join(', ')} because they have mapped key-value store entries`,
    });
  }

  await this.prisma.insurerKeyValueCategory.updateMany({
    where: { id: { in: foundIds } },
    data: { deleted: true, updatedAt: new Date() },
  });

  return { message: 'Deleted successfully' };
}

}
