import { Inject, Injectable } from "@nestjs/common";
import {
  CreateAddonsDto,
  SearchAddonsDto,
  UpdateAddonsDto,
} from "./dto/general-addon.dto";
import { firstValueFrom, Observable } from "rxjs";
import { GeneralAddonsValue } from "./interface/general-addons.interface";
import type { ClientGrpc } from "@nestjs/microservices";
import { DeleteDto } from "@app/shared/dtos/pagination.dto";

interface IMasterManagementServiceGrpc {
  CreateGeneralAddons(
    data: CreateAddonsDto,
    meta?: Record<string, any>,
  ): Observable<GeneralAddonsValue>;
  GetGeneralAddons(data: {
    id: string;
    meta?: Record<string, any>;
  }): Observable<GeneralAddonsValue>;

  listGeneralAddons(data: {
    page: number;
    limit: number;
    motorCategoryId: string;
  }): Observable<{
    items: GeneralAddonsValue[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  updateGeneralAddons(
    data: { id: string; meta?: Record<string, any> } & UpdateAddonsDto,
  ): Observable<GeneralAddonsValue>;
  deleteGeneralAddons(data: {
    ids: string[];
    meta?: Record<string, any>;
  }): Observable<{}>;
  SearchGeneralAddons(
    data: SearchAddonsDto,
  ): Observable<{ items: SearchAddonsDto[]; total: number }>;
}
@Injectable()
export class GeneralAddonsService {
  private grpcService: IMasterManagementServiceGrpc;

  constructor(
    @Inject("MASTER_MANAGEMENT") private readonly client: ClientGrpc,
  ) {}

  onModuleInit() {
    this.grpcService = this.client.getService<IMasterManagementServiceGrpc>(
      "MasterManagementService",
    );
  }
  async CreateGeneralAddons(dto: CreateAddonsDto, meta?: Record<string, any>) {
    const payload = { ...dto, meta };
    return await firstValueFrom(this.grpcService.CreateGeneralAddons(payload));
  }

  async GetGeneralAddons(id: string, meta?: Record<string, any>) {
    return await firstValueFrom(
      this.grpcService.GetGeneralAddons({ id, meta }),
    );
  }

  async listGeneralAddons(pagination: {
    page: number;
    limit: number;
    filters?: Record<string, any>;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    searchTerm?: string;
    dropdown?: boolean;
  }) {
    const {
      page,
      limit,
      filters = {},
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
    } = pagination;

    const grpcPayload: any = { page, limit, ...filters };
    if (sortBy) grpcPayload.sortBy = sortBy;
    if (sortOrder) grpcPayload.sortOrder = sortOrder;
    if (searchTerm) grpcPayload.searchTerm = searchTerm;
    if (dropdown !== undefined) grpcPayload.dropdown = dropdown;

    const res: any = await firstValueFrom(
      this.grpcService.listGeneralAddons(grpcPayload),
    );

    const total = res?.total ?? res?.totalItems ?? 0;

    return {
      items: res?.items ?? [],
      total,
      currentPage: res?.currentPage ?? page,
      totalPages: res?.totalPages ?? Math.ceil(total / limit),
      limit,
    };
  }

  async updateGeneralAddons(dto: UpdateAddonsDto & { id: string }, meta?: any) {
    return await firstValueFrom(
      this.grpcService.updateGeneralAddons({ ...dto, meta }),
    );
  }

  async deleteGeneralAddons(dto: DeleteDto, meta?: Record<string, any>) {
    return await firstValueFrom(
      this.grpcService.deleteGeneralAddons({ ids: dto.ids, meta }),
    );
  }

  async GeneralAddonsSearch(searchDto: SearchAddonsDto) {
    return await firstValueFrom(
      this.grpcService.SearchGeneralAddons(searchDto),
    );
  }
}
