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

  async listState(pagination: { page: number; limit: number;filters?: Record<string, any> }) {
     const { page, limit, filters = {} } = pagination;
    const res = await firstValueFrom(
      this.grpcService.listGeneralState({
        page,
      limit,
      ...filters, 
      })
    );
  const total = (res as any).total !== undefined ? (res as any).total : res.totalItems || 0;

    return {
      items: res.items || [],
    total: total,
    currentPage: res.currentPage || page,
    totalPages: res.totalPages || Math.ceil(total / limit),
    limit,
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