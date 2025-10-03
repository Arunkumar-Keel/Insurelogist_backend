export interface PaginationArgs {
  skip?: number;
  take?: number;
}

export interface FindManyArgs<T> extends PaginationArgs {
  where?: Partial<T>;
  orderBy?: Record<string, "asc" | "desc">;
  select?: any;
  include?: any;
}