import { Inject, Injectable, OnModuleInit, Logger } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';
import {
  CreateGeneralMedicalQuestionDto,
  UpdateGeneralMedicalQuestionDto,
  ListGeneralMedicalQuestionsQueryDto,
} from './dto/general-medical-question.dto';
import { GeneralMedicalQuestion } from './interface/general-medical-question.interface';

interface IMasterManagementGrpc {
  CreateGeneralMedicalQuestion(data: any): Observable<{ question: GeneralMedicalQuestion }>;
  GetGeneralMedicalQuestion(data: { id: string }): Observable<{ question: GeneralMedicalQuestion }>;
  ListGeneralMedicalQuestions(data: any): Observable<{
    items: GeneralMedicalQuestion[];
    total: number;
    currentPage: number;
    totalPages: number;
  }>;
  UpdateGeneralMedicalQuestion(data: any): Observable<{ question: GeneralMedicalQuestion }>;
  DeleteGeneralMedicalQuestion(data: { id: string }): Observable<any>;
}

@Injectable()
export class GeneralMedicalQuestionsGatewayService implements OnModuleInit {
  private readonly logger = new Logger(GeneralMedicalQuestionsGatewayService.name);
  private grpcService: IMasterManagementGrpc;

  constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<IMasterManagementGrpc>('MasterManagementService');
  }

  async create(dto: CreateGeneralMedicalQuestionDto) {
    const payload: any = { ...dto };
    if (payload.config && typeof payload.config === 'object') {
      payload.config = JSON.stringify(payload.config);
    }
    return firstValueFrom(this.grpcService.CreateGeneralMedicalQuestion(payload));
  }

  async getById(id: string) {
    return firstValueFrom(this.grpcService.GetGeneralMedicalQuestion({ id }));
  }

  async list(query: ListGeneralMedicalQuestionsQueryDto) {
    return firstValueFrom(this.grpcService.ListGeneralMedicalQuestions(query));
  }

  async update(id: string, dto: UpdateGeneralMedicalQuestionDto) {
    const payload: any = { id, ...dto };
    if (payload.config && typeof payload.config === 'object') {
      payload.config = JSON.stringify(payload.config);
    }
    return firstValueFrom(this.grpcService.UpdateGeneralMedicalQuestion(payload));
  }

  async delete(id: string) {
    return firstValueFrom(this.grpcService.DeleteGeneralMedicalQuestion({ id }));
  }
}
