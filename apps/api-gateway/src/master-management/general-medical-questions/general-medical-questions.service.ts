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

function tryParseJson(value: any) {
  if (typeof value !== 'string' || !value.trim()) return value === '' ? null : value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function deserializeGeneralQuestion(q: any): any {
  if (!q) return q;
  return {
    ...q,
    config: tryParseJson(q.config),
    validation: tryParseJson(q.validation),
    applicabilityRule: tryParseJson(q.applicabilityRule),
    childMaps: (q.childMaps || []).map((l: any) => ({
      ...l,
      condition: tryParseJson(l.condition),
      config: tryParseJson(l.config),
      child: deserializeGeneralQuestion(l.child),
    })),
    parentMaps: (q.parentMaps || []).map((l: any) => ({
      ...l,
      condition: tryParseJson(l.condition),
      config: tryParseJson(l.config),
      parent: deserializeGeneralQuestion(l.parent),
    })),
    children: (q.children || []).map(deserializeGeneralQuestion),
  };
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
    for (const key of ['config', 'validation', 'applicabilityRule']) {
      if (payload[key] && typeof payload[key] === 'object') {
        payload[key] = JSON.stringify(payload[key]);
      }
    }
    const res = await firstValueFrom(this.grpcService.CreateGeneralMedicalQuestion(payload));
    return { ...res, question: deserializeGeneralQuestion(res?.question) };
  }

  async getById(id: string) {
    const res = await firstValueFrom(this.grpcService.GetGeneralMedicalQuestion({ id }));
    return { ...res, question: deserializeGeneralQuestion(res?.question) };
  }

  async list(query: ListGeneralMedicalQuestionsQueryDto) {
    const res = await firstValueFrom(this.grpcService.ListGeneralMedicalQuestions(query));
    return {
      ...res,
      items: (res?.items || []).map(deserializeGeneralQuestion),
    };
  }

  async update(id: string, dto: UpdateGeneralMedicalQuestionDto) {
    const payload: any = { id, ...dto };
    for (const key of ['config', 'validation', 'applicabilityRule']) {
      if (payload[key] && typeof payload[key] === 'object') {
        payload[key] = JSON.stringify(payload[key]);
      }
    }
    const res = await firstValueFrom(this.grpcService.UpdateGeneralMedicalQuestion(payload));
    return { ...res, question: deserializeGeneralQuestion(res?.question) };
  }

  async delete(id: string) {
    return firstValueFrom(this.grpcService.DeleteGeneralMedicalQuestion({ id }));
  }
}
