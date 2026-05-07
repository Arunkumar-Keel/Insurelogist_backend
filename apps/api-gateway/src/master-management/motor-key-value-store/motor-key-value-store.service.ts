import { Inject, Injectable } from "@nestjs/common";
import { firstValueFrom, Observable } from "rxjs";
import {
  CreateMotorKeyValueStoreDto,
  ListMotorKeyValueStoreDto,
  SearchCategoryDto,
  UpdateMotorKeyValueStoreDto,
} from "./dto/motor-key-value-store.dto";
import {
  KeyValueStore,
  ListKeyValueStoreParams,
} from "./interface/key-value-store.interface";
import type { ClientGrpc } from "@nestjs/microservices";
import { DeleteDto } from "@app/shared/dtos/pagination.dto";

interface IMasterManagementServiceGrpc {
  createKeyValueStore(
    data: CreateMotorKeyValueStoreDto,
    meta?: Record<string, any>,
  ): Observable<KeyValueStore>;
  getKeyValueStore(data: {
    id: string;
    meta?: Record<string, any>;
  }): Observable<KeyValueStore>;
  listKeyValueStorePaginated(data: {
    page: number;
    limit: number;
    
  }): Observable<{
    items: ListMotorKeyValueStoreDto[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  updateKeyValueStore(
    data: {
      id: string;
      meta?: Record<string, any>;
    } & UpdateMotorKeyValueStoreDto,
  ): Observable<KeyValueStore>;
  deleteKeyValueStore(data: {
    ids: string[];
    meta?: Record<string, any>;
  }): Observable<{}>;
  keyValueStoreSearch(
    data: SearchCategoryDto,
  ): Observable<{ items: SearchCategoryDto[]; total: number }>;
}
@Injectable()
export class MotorKeyValueStoreService {
  private grpcService: IMasterManagementServiceGrpc;

  constructor(
    @Inject("MASTER_MANAGEMENT") private readonly client: ClientGrpc,
  ) {}

  onModuleInit() {
    this.grpcService = this.client.getService<IMasterManagementServiceGrpc>(
      "MasterManagementService",
    );
  }

  async createKeyValueStore(
    dto: CreateMotorKeyValueStoreDto,
    meta?: Record<string, any>,
  ) {
    const payload = { ...dto, meta };

    return await firstValueFrom(this.grpcService.createKeyValueStore(payload));
  }

  async getKeyValueStore(id: string, meta?: Record<string, any>) {
    return await firstValueFrom(
      this.grpcService.getKeyValueStore({ id, meta }),
    );
  }

  async listKeyValueStorePaginated(pagination: ListKeyValueStoreParams) {
    const {
      page,
      limit,
      filters = {},
      sortBy = "createdAt",
      sortOrder = "desc",
      searchTerm,
      dropdown = false,
    } = pagination;

    const grpcPayload = {
      page,
      limit,
      sortBy,
      sortOrder,
      searchTerm,
      dropdown,
      ...filters,
    };

    

   
    

    const res: any = await firstValueFrom(
      this.grpcService.listKeyValueStorePaginated(grpcPayload),
    );

    const total = res.total ?? 0;

    return {
      items: res.items || [],
      total,
      currentPage: res.page ?? page,
      limit,
      totalPages: limit > 0 ? Math.ceil(total / limit) : 1,
    };
  }

  async updateKeyValueStore(
    dto: UpdateMotorKeyValueStoreDto & { id: string },
    meta?: any,
  ) {
    return await firstValueFrom(
      this.grpcService.updateKeyValueStore({ ...dto, meta }),
    );
  }

  async deleteKeyValueStore(dto: DeleteDto, meta?: Record<string, any>) {
    return await firstValueFrom(
      this.grpcService.deleteKeyValueStore({ ids: dto.ids, meta }),
    );
  }

  async keyValueStoreSearch(searchDto: SearchCategoryDto) {
    return await firstValueFrom(
      this.grpcService.keyValueStoreSearch(searchDto),
    );
  }
}
