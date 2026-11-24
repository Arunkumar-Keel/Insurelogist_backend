import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';
import { CreateProposalTransactionDto } from './dto/create-proposal-transaction.dto';
import { UpdateProposalTransactionDto } from './dto/update-proposal-transaction.dto';

interface InsurelogistGrpcService {
  CreateProposalTransaction(data: any): Observable<any>;
  GetProposalTransaction(data: any): Observable<any>;
  UpdateProposalTransactionStatus(data: any): Observable<any>;
}

@Injectable()
export class ProposalService implements OnModuleInit {
  private grpcService: InsurelogistGrpcService;

  constructor(
    @Inject('INSURELOGIST') private readonly client: ClientGrpc,
  ) {}

  onModuleInit() {
    this.grpcService = this.client.getService<InsurelogistGrpcService>('InsurelogistService');
  }

  async createProposalTransaction(dto: CreateProposalTransactionDto, meta?: Record<string, any>) {
    const payload = {
      ...dto,
      metadata: typeof dto.metadata === 'object' ? JSON.stringify(dto.metadata) : dto.metadata,
      meta,
    };
    return await firstValueFrom(this.grpcService.CreateProposalTransaction(payload));
  }

  async getProposalTransaction(id: string, transactionId?: string, meta?: Record<string, any>) {
    const payload = {
      id: id || '',
      transactionId: transactionId || '',
      meta,
    };
    return await firstValueFrom(this.grpcService.GetProposalTransaction(payload));
  }

  async updateProposalTransaction(entityId: string, dto: UpdateProposalTransactionDto, meta?: Record<string, any>) {
    const lookupId = entityId || dto.entityId;
    const payload = {
      id: lookupId,
      entityId: lookupId,
      ...dto,
      metadata: typeof dto.metadata === 'object' ? JSON.stringify(dto.metadata) : dto.metadata,
      meta,
    };
    return await firstValueFrom(this.grpcService.UpdateProposalTransactionStatus(payload));
  }
}
