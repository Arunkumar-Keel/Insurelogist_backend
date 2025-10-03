import { PrismaClient } from "@prisma/client";
import { FindManyArgs } from "../interfaces/prisma-repo.interface";

export class BaseRepository<
  T,
  CreateInput,
  UpdateInput,
  PrismaModelType extends Record<string, any> = any,
  PrismaClientType extends PrismaClient = PrismaClient,
> {
  constructor(
    protected readonly prisma: PrismaClientType,
    private readonly model: PrismaModelType
  ) {}

  async create(data: CreateInput): Promise<T> {
    return this.model.create({ data });
  }

  async findAll(args?: FindManyArgs<T>): Promise<T[]> {
    const { where, skip, take, orderBy, select, include } = args || {};
    return this.model.findMany({ where, skip, take, orderBy, select, include });
  }

  async findOne(
    where: Partial<T>,
    select?: any,
    include?: any
  ): Promise<T | null> {
    return this.model.findUnique({ where, select, include });
  }

  async update(where: Partial<T>, data: UpdateInput): Promise<T> {
    return this.model.update({ where, data });
  }

  async delete(where: Partial<T>): Promise<T> {
    return this.model.delete({ where });
  }

  async softDelete(
    where: Partial<T>,
    deletedAtField = "deletedAt"
  ): Promise<T> {
    return this.model.update({
      where,
      data: { [deletedAtField]: new Date() } as any,
    });
  }

  async restore(where: Partial<T>, deletedAtField = "deletedAt"): Promise<T> {
    return this.model.update({
      where,
      data: { [deletedAtField]: null } as any,
    });
  }

  async upsert(
    where: Partial<T>,
    create: CreateInput,
    update: UpdateInput
  ): Promise<T> {
    return (this.model as any).upsert({ where, create, update });
  }

  async count(where?: Partial<T>): Promise<number> {
    return this.model.findMany({ where }).then((res: T[]) => res.length);
  }
  
  async runInTransaction<R>(
    callback: (prisma: PrismaClientType) => Promise<R>
  ): Promise<R> {
    return this.prisma.$transaction(callback);
  }
}
