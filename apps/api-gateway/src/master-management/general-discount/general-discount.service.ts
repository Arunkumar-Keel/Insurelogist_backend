import { Inject, Injectable } from "@nestjs/common";
import {
  CreateGeneralDiscountDto,
  UpdateGeneralDiscountDto,
} from "./dto/general-discount.dto";
import { firstValueFrom, Observable } from "rxjs";
import { DiscountValue } from "./interface/general-discount.interface";
import type { ClientGrpc } from "@nestjs/microservices";
import { DeleteDto } from "@app/shared/dtos/pagination.dto";

interface IMasterManagementServiceGrpc {
  CreateGeneralDiscount(
    data: CreateGeneralDiscountDto,
    meta?: Record<string, any>,
  ): Observable<DiscountValue>;
  ListGeneralDiscountAll(data: {}): Observable<{ items: DiscountValue[] }>;
  GetGeneralDiscount(data: {
    id: string;
    meta?: Record<string, any>;
  }): Observable<DiscountValue>;
  listGeneralDiscount(data: {
    page: number;
    limit: number;
    motorCategoryId: string;
  }): Observable<{
    items: DiscountValue[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  updateGeneralDiscount(
    data: { id: string; meta?: Record<string, any> } & UpdateGeneralDiscountDto,
  ): Observable<DiscountValue>;
  deleteGeneralDiscount(data: {
    ids: string[];
    meta?: Record<string, any>;
  }): Observable<{}>;
}
@Injectable()
export class GeneralDiscountService {
  private grpcService: IMasterManagementServiceGrpc;

  constructor(
    @Inject("MASTER_MANAGEMENT") private readonly client: ClientGrpc,
  ) {}

  onModuleInit() {
    this.grpcService = this.client.getService<IMasterManagementServiceGrpc>(
      "MasterManagementService",
    );
  }
  async CreateGeneralDiscount(
    dto: CreateGeneralDiscountDto,
    meta?: Record<string, any>,
  ) {
    //  const payload = { ...dto, meta };
    //  return await firstValueFrom(this.grpcService.CreateGeneralDiscount(payload));

    const { policyTypeId, ...restDto } = dto;
    const payload = { ...restDto, policyTypeIds: policyTypeId, meta };

    return await firstValueFrom(
      this.grpcService.CreateGeneralDiscount(payload as any),
    );
  }

  async GetGeneralDiscount(id: string, meta?: Record<string, any>) {
    return await firstValueFrom(
      this.grpcService.GetGeneralDiscount({ id, meta }),
    );
  }

  async listGeneralDiscount(pagination: {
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

    
    

    const grpcPayload: any = {
      page,
      limit,
      ...filters,
    };

   
    

    if (sortBy) grpcPayload.sortBy = sortBy;
    if (sortOrder) grpcPayload.sortOrder = sortOrder;
    if (searchTerm) grpcPayload.searchTerm = searchTerm;
    if (dropdown !== undefined) grpcPayload.dropdown = dropdown;

    const res: any = await firstValueFrom(
      this.grpcService.listGeneralDiscount(grpcPayload),
    );

    const total = res.total ?? res.totalItems ?? 0;

    return {
      items: res.items ?? [],
      total,
      currentPage: res.currentPage ?? page,
      totalPages: res.totalPages ?? Math.ceil(total / limit),
      limit,
    };
  }

  async updateGeneralDiscount(
    dto: UpdateGeneralDiscountDto & { id: string },
    meta?: any,
  ) {
    //  return await firstValueFrom(this.grpcService.updateGeneralDiscount({ ...dto, meta }));

    const { policyTypeId, ...restDto } = dto;
    const payload = { ...restDto, policyTypeIds: policyTypeId, meta };
    return await firstValueFrom(
      this.grpcService.updateGeneralDiscount(payload as any),
    );
  }

  async deleteGeneralDiscount(dto: DeleteDto, meta?: Record<string, any>) {
    return await firstValueFrom(
      this.grpcService.deleteGeneralDiscount({ ids: dto.ids, meta }),
    );
  }
}
