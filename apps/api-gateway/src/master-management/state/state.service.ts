import { Inject, Injectable } from '@nestjs/common';
import { CreateGeneralStateDto,UpdateGeneralStateDto ,SearchGeneralStateDto,ListGeneralStateDto} from './dto/state.dto';
import { StateValue } from '../interfaces/motor-general-state.interface';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';

interface IMasterManagementServiceGrpc {

createGeneralState(data: CreateGeneralStateDto): Observable<StateValue>;
  listGeneralState(filter?: { search?: string; active?: boolean; page?: number; limit?: number }): Observable<StateValue[]>;
  getGeneralState(data: { id: string }): Observable<StateValue>;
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
  async createGeneralState(dto: CreateGeneralStateDto) {
     return await firstValueFrom(this.grpcService.createGeneralState(dto));
   }
 
   async listStateAll() {
     const res = await firstValueFrom(this.grpcService.listStateAll({}));
     return res.items;
   }
 
   async getState(id: string) {
     return await firstValueFrom(this.grpcService.getGeneralState({ id }));
   }
   async listState(filterDto: ListGeneralStateDto) {
     return await firstValueFrom(
       this.grpcService.listGeneralState(filterDto)
     );
   }
 
   async updateState(dto: UpdateGeneralStateDto & { id: string }) {
     return await firstValueFrom(this.grpcService.updateGeneralState(dto));
   }
 
   async deleteState(id: string) {
     return await firstValueFrom(
       this.grpcService.deleteGeneralState({ id })
     );
   }
   async stateSearch(searchDto: SearchGeneralStateDto) {
     return await firstValueFrom(
       this.grpcService.stateSearch(searchDto)
     );
 
   }
}
