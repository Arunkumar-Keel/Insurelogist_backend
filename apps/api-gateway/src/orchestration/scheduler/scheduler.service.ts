import { Inject, Injectable } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';

interface ISchedulerServiceGrpc {
  TriggerKeyRotation(data: {
    authConfigId: string;
    meta?: Record<string, any>;
  }): Observable<{
    success: boolean;
    message: string;
  }>;
}

@Injectable()
export class SchedulerService {
  private grpcService: ISchedulerServiceGrpc;

  constructor(@Inject('ORCHESTRATION_SVC') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<ISchedulerServiceGrpc>('OrchestrationService');
  }

  async triggerKeyRotation(authConfigId: string, meta?: Record<string, any>) {    
    return await firstValueFrom(
      this.grpcService.TriggerKeyRotation({ authConfigId, meta }),
    );
  }
}