// src/common/services/repository.service.ts
import {
  FindManyArgs,
  PaginationResult,
  BulkOperationResult,
} from "../interfaces/prisma-repo.interface";
import { Inject,Injectable } from "@nestjs/common";
import type { PrismaAdapter } from "../prisma/prisma-adapter";
import  { PRISMA_ADAPTER } from "../prisma/prisma.token";

@Injectable()
export class RepositoryService {
  constructor(
    @Inject(PRISMA_ADAPTER)
    protected readonly prismaService: PrismaAdapter
  ) {}
// @Injectable()
// export class RepositoryService {
//   constructor(protected readonly prismaService: any) {}

  getModel(modelName: string) {
    return this.prismaService[modelName];
  }

  async create<T, CreateInput>(
    modelName: string,
    data: CreateInput
  ): Promise<T> {
    return this.getModel(modelName).create({ data });
  }

  async createMany<CreateInput>(
    modelName: string,
    data: CreateInput[]
  ): Promise<{ count: number }> {
    return this.getModel(modelName).createMany({ data, skipDuplicates: true });
  }

  async findAll<T>(modelName: string, args?: FindManyArgs<T>): Promise<T[]> {
    const { where, skip, take, orderBy, select, include } = args || {};
    return this.getModel(modelName).findMany({
      where,
      skip,
      take,
      orderBy,
      select,
      include,
    });
  }

  async findAllPaginated<T>(
    modelName: string,
    args?: FindManyArgs<T>
  ): Promise<PaginationResult<T>> {
    const { where, skip = 0, take = 10, orderBy, select, include } = args || {};
    const model = this.getModel(modelName);

    const [data, total] = await Promise.all([
      model.findMany({ where, skip, take, orderBy, select, include }),
      model.count({ where }),
    ]);

    const page = Math.floor(skip / take) + 1;
    const totalPages = Math.ceil(total / take);

    return {
      data,
      total,
      page,
      pageSize: take,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    };
  }

  async findOne<T>(
    modelName: string,
    where: Partial<T>,
    select?: any,
    include?: any
  ): Promise<T | null> {
    return this.getModel(modelName).findUnique({ where, select, include });
  }

  async findFirst<T>(
    modelName: string,
    where?: Partial<T>,
    options?: { select?: any; include?: any; orderBy?: any } | any,
    include?: any
  ): Promise<T | null> {
    if (options && (options.orderBy !== undefined || options.select !== undefined || options.include !== undefined)) {
      const { select, include: optInclude, orderBy } = options;
      return this.getModel(modelName).findFirst({
        where,
        ...(select ? { select } : {}),
        ...(optInclude || include ? { include: optInclude || include } : {}),
        ...(orderBy ? { orderBy } : {}),
      });
    }
    return this.getModel(modelName).findFirst({ where, select: options, include });
  }

  async findUnique<T>(
  modelName: string,
  args: {
    where: Partial<T>;
    select?: any;
    include?: any;
  }
): Promise<T | null> {
  return this.getModel(modelName).findUnique(args);
}


  async update<T, UpdateInput>(
    modelName: string,
    where: Partial<T>,
    data: UpdateInput,
    options: { include?: any; select?: any } = {}

  ): Promise<T> {
    return this.getModel(modelName).update({ where, data, ...options
 });
  }

  async updateMany<T, UpdateInput>(
    modelName: string,
    where: Partial<T>,
    data: UpdateInput
  ): Promise<{ count: number }> {
    return this.getModel(modelName).updateMany({ where, data });
  }

  async delete<T>(modelName: string, where: Partial<T>): Promise<T> {
    return this.getModel(modelName).delete({ where });
  }

  async deleteMany<T>(
    modelName: string,
    where: Partial<T>
  ): Promise<{ count: number }> {
    return this.getModel(modelName).deleteMany({ where });
  }

  async softDelete<T>(
    modelName: string,
    where: Partial<T>,
    deletedAtField = "deletedAt"
  ): Promise<T> {
    return this.getModel(modelName).update({
      where,
      data: { [deletedAtField]: new Date() } as any,
    });
  }

  async restore<T>(
    modelName: string,
    where: Partial<T>,
    deletedAtField = "deletedAt"
  ): Promise<T> {
    return this.getModel(modelName).update({
      where,
      data: { [deletedAtField]: null } as any,
    });
  }

  async upsert<T, CreateInput, UpdateInput>(
    modelName: string,
    where: Partial<T>,
    create: CreateInput,
    update: UpdateInput
  ): Promise<T> {
    return this.getModel(modelName).upsert({ where, create, update });
  }

  async count<T>(modelName: string, where?: Partial<T>): Promise<number> {
    return this.getModel(modelName).count({ where });
  }

  async exists<T>(modelName: string, where: Partial<T>): Promise<boolean> {
    const count = await this.count(modelName, where);
    return count > 0;
  }

  async runInTransaction<R>(callback: (prisma: any) => Promise<R>): Promise<R> {
    return this.prismaService.$transaction(callback);
  }
  
  async bulkUpsert<T, CreateInput, UpdateInput>(
    modelName: string,
    records: Array<{
      where: Partial<T>;
      create: CreateInput;
      update: UpdateInput;
    }>
  ): Promise<BulkOperationResult> {
    let success = 0;
    let failed = 0;
    const errors: string[] = [];

    await this.runInTransaction(async () => {
      const model = this.getModel(modelName);

      for (let i = 0; i < records.length; i++) {
        try {
          await model.upsert(records[i]);
          success++;
        } catch (error) {
          failed++;
          errors.push(`Record ${i}: ${error.message}`);
        }
      }
    });

    return { success, failed, errors };
  }
  
  async findWithFilters<T>(
    modelName: string,
    filters: Record<string, any>
  ): Promise<T[]> {
    const where: any = {};

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        if (typeof value === "string") {
          where[key] = { contains: value, mode: "insensitive" };
        } else {
          where[key] = value;
        }
      }
    });

    return this.getModel(modelName).findMany({ where });
  }
  async findActiveById<T>(
  modelName: string,
  id: string,
  select?: any,
  include?: any
): Promise<T | null> {
  return this.getModel(modelName).findFirst({
    where: {
      id,
      isDeleted: false,
    },
    select,
    include,
  });
}

}
