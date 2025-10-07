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
  listStateAll(data: {}): Observable<{ items: StateValue[] }>;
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

  async listStateAll(): Promise<StateValue[]> {
    const res = await firstValueFrom(this.grpcService.listStateAll({}));
    return res.items;
  }

  async getState(id: string): Promise<StateValue> {
    return await firstValueFrom(this.grpcService.getGeneralState({ id }));
  }

  async listState(pagination: { page: number; limit: number }) {
    const res = await firstValueFrom(
      this.grpcService.listGeneralState({
        page: pagination.page,
        limit: pagination.limit,
      })
    );

    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || Math.ceil((res.totalItems || 0) / pagination.limit),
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