import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralStateDto, UpdateGeneralStateDto, SearchGeneralStateDto } from './dto/state.dto';
import { StateValue } from '../interfaces/motor-general-state.interface';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';

interface IMasterManagementServiceGrpc {
  createGeneralState(data: CreateGeneralStateDto): Observable<StateValue>;
  getGeneralState(data: { id: string }): Observable<StateValue>; 
  listGeneralState(data: { page: number; limit: number }): Observable<{
    items: StateValue[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;
  updateGeneralState(data: { id: string } & UpdateGeneralStateDto): Observable<StateValue>;
  deleteGeneralState(data: { id: string }): Observable<{}>;
  stateSearch(data: SearchGeneralStateDto): Observable<{ items: SearchGeneralStateDto[]; total: number }>;
}

@Injectable()
export class StateService {
  private grpcService: IMasterManagementServiceGrpc;
  
  constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }
  
  onModuleInit() {
    this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
  }

  async createGeneralState(dto: CreateGeneralStateDto): Promise<StateValue> {
    return await firstValueFrom(this.grpcService.createGeneralState(dto));
  }

 

  async getState(id: string): Promise<StateValue> {
    return await firstValueFrom(this.grpcService.getGeneralState({ id }));
  }

  async listState(
  pagination: {
    page: number;
    limit: number;
    name?: string;
    code?: string;
    displayName?: string;
    active?: boolean;
    countryId?: string;
    createdBy?: string;
    updatedBy?: string;
    deleted?: boolean;
    sortBy?: string;
    searchTerm?: string;
    filter?: Record<string, any>;
  },
  sortBy: string = "createdAt",
  sortOrder: "asc" | "desc" = "desc",
  searchTerm?: string,
  dropdown: boolean = false
): Promise<{
  items: any[];
  total: number;
  currentPage: number;
  totalPages: number;
  limit: number;
}> {
  const { page, limit, ...filters } = pagination;

  // Ensure default values and type safety
  const parsedPage = Number(page) || 1;
  const parsedLimit = Number(limit) || 10;

  // Prepare request payload for gRPC
  const payload = {
    page: parsedPage,
    limit: parsedLimit,
    ...filters,
    sortBy,
    sortOrder,
    searchTerm,
    dropdown,
  };

  // Call gRPC service safely
  const res = await firstValueFrom(this.grpcService.listGeneralState(payload));

  // Normalize total count (to handle different response field names)
  const total =
    (res as any).total ??
    (res as any).totalItems ??
    res?.items?.length ??
    0;

  // Return normalized response
  return {
    items: res.items || [],
    total,
    currentPage: res.currentPage || parsedPage,
    totalPages: res.totalPages || Math.ceil(total / parsedLimit),
    limit: parsedLimit,
  };
}

  async updateState(id: string, dto: UpdateGeneralStateDto): Promise<StateValue> {
    return await firstValueFrom(this.grpcService.updateGeneralState({ ...dto, id }));
  }

  async deleteState(id: string): Promise<void> {
    await firstValueFrom(this.grpcService.deleteGeneralState({ id }));
  }

  async stateSearch(searchDto: SearchGeneralStateDto) {
    return await firstValueFrom(this.grpcService.stateSearch(searchDto));
  }
}