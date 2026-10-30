import { Inject, Injectable, OnModuleInit, Logger } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';
import {
  CreateInsurerMedicalQuestionDto,
  UpdateInsurerMedicalQuestionDto,
  ListInsurerMedicalQuestionsQueryDto,
} from './dto/insurer-medical-question.dto';
import { InsurerMedicalQuestion } from './interface/insurer-medical-question.interface';

interface IMotorInsuranceGrpc {
  CreateInsurerMedicalQuestion(data: any): Observable<{ question: InsurerMedicalQuestion }>;
  GetInsurerMedicalQuestion(data: { id: string }): Observable<{ question: InsurerMedicalQuestion }>;
  ListInsurerMedicalQuestions(data: any): Observable<{
    items: InsurerMedicalQuestion[];
    total: number;
    currentPage: number;
    totalPages: number;
  }>;
  UpdateInsurerMedicalQuestion(data: any): Observable<{ question: InsurerMedicalQuestion }>;
  DeleteInsurerMedicalQuestion(data: { id: string }): Observable<any>;
}

@Injectable()
export class InsurerMedicalQuestionsGatewayService implements OnModuleInit {
  private readonly logger = new Logger(InsurerMedicalQuestionsGatewayService.name);
  private grpcService: IMotorInsuranceGrpc;

  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<IMotorInsuranceGrpc>('MotorInsuranceService');
  }

  async create(dto: CreateInsurerMedicalQuestionDto) {
    const payload: any = { ...dto };
    if (payload.config && typeof payload.config === 'object') {
      payload.config = JSON.stringify(payload.config);
    }
    return firstValueFrom(this.grpcService.CreateInsurerMedicalQuestion(payload));
  }

  async getById(id: string) {
    return firstValueFrom(this.grpcService.GetInsurerMedicalQuestion({ id }));
  }

  async list(query: ListInsurerMedicalQuestionsQueryDto) {
    return firstValueFrom(this.grpcService.ListInsurerMedicalQuestions(query));
  }

  async update(id: string, dto: UpdateInsurerMedicalQuestionDto) {
    const payload: any = { id, ...dto };
    if (payload.config && typeof payload.config === 'object') {
      payload.config = JSON.stringify(payload.config);
    }
    return firstValueFrom(this.grpcService.UpdateInsurerMedicalQuestion(payload));
  }

  async delete(id: string) {
    return firstValueFrom(this.grpcService.DeleteInsurerMedicalQuestion({ id }));
  }
}
