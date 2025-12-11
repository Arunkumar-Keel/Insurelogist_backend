import { Inject, Injectable } from '@nestjs/common';
import { TransformRequestDto, TransformResponseDto } from './dto/transform-request.dto';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';

interface OrchestratorServiceGrpc {
  TransformData(data: TransformRequestDto): Observable<TransformResponseDto>;
}

@Injectable()
export class TransformService {
 private grpcService: OrchestratorServiceGrpc;
   constructor(@Inject('ORCHESTRATION_SVC') private readonly client: ClientGrpc) { }
   onModuleInit() {
     this.grpcService = this.client.getService<OrchestratorServiceGrpc>('OrchestrationService');
   }
 
 
   async createTransform(
    dto: TransformRequestDto,
  ): Promise<TransformResponseDto> {
    return await firstValueFrom(this.grpcService.TransformData(dto));
  }
 
}
