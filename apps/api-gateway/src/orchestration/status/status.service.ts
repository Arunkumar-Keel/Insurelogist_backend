import { Inject, Injectable } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import { Status } from './interface/status.interface';
import type { ClientGrpc } from '@nestjs/microservices';


interface IOrchestrationServiceGrpc {
  getStatus(data: { id: string, meta?: Record<string, any> }): Observable<any>;
  getCurrentStep(data: { id: string, meta?: Record<string, any> }): Observable<any>;

 
}
@Injectable()
export class StatusService {
  private grpcService: IOrchestrationServiceGrpc;
 
   constructor(@Inject('ORCHESTRATION_SVC') private readonly client: ClientGrpc) { }
 
   onModuleInit() {
     this.grpcService = this.client.getService<IOrchestrationServiceGrpc>('OrchestrationService');
   }

    async getStatus(id: string, meta?: Record<string, any>) {
       return await firstValueFrom(this.grpcService.getStatus({ id, meta }));
     }

      async getCurrentStep(id: string, meta?: Record<string, any>) {
       return await firstValueFrom(this.grpcService.getCurrentStep({ id, meta }));
     }
}
