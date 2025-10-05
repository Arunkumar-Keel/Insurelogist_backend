export interface FindManyArgs<T> {
  where?: Partial<T> | any; 
  skip?: number;
  take?: number;
  orderBy?:
    | Record<string, "asc" | "desc">
    | Record<string, "asc" | "desc">[]
    | any; 
  select?: any; 
  include?: any;
  cursor?: any; 
  distinct?: any;
}
export interface PaginationResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}
export interface BulkOperationResult {
  success: number;
  failed: number;
  errors?: string[];
  successIds?: string[];
  failedIds?: string[];
}
export interface FindWithCursorArgs<T> {
  cursor?: any;
  take?: number;
  skip?: number;
  where?: Partial<T> | any;
  orderBy?: Record<string, "asc" | "desc"> | Record<string, "asc" | "desc">[];
  select?: any;
  include?: any;
}
export interface UpsertRecord<T, CreateInput, UpdateInput> {
  where: Partial<T>;
  create: CreateInput;
  update: UpdateInput;
}
export interface AdvancedFindArgs<T> extends FindManyArgs<T> {
  search?: string;
  dateRange?: {
    field: keyof T;
    from?: Date;
    to?: Date;
  };
  filters?: Record<string, any>;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}
export interface SoftDeleteOptions {
  deletedAtField?: string;
  deletedByField?: string;
  deletedBy?: string;
}

export type TransactionCallback<PrismaType, R> = (
  prisma: PrismaType
) => Promise<R>;
