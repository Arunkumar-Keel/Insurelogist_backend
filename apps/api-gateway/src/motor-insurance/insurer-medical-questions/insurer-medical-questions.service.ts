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

function tryParseJson(value: any) {
  if (typeof value !== 'string' || !value.trim()) return value === '' ? null : value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function serializeLinkInputs(links: any[]) {
  if (!Array.isArray(links)) return links;
  return links.map((l) => {
    const out = { ...l };
    for (const key of ['condition', 'config']) {
      if (out[key] && typeof out[key] === 'object') {
        out[key] = JSON.stringify(out[key]);
      }
    }
    return out;
  });
}

function deserializeInsurerQuestion(q: any) {
  if (!q) return q;
  return {
    ...q,
    config: tryParseJson(q.config),
    validation: tryParseJson(q.validation),
    generalMaps: (q.generalMaps || []).map((m: any) => ({
      ...m,
      transformRule: tryParseJson(m.transformRule),
    })),
    childLinks: (q.childLinks || []).map((l: any) => ({
      ...l,
      condition: tryParseJson(l.condition),
      config: tryParseJson(l.config),
    })),
    parentLinks: (q.parentLinks || []).map((l: any) => ({
      ...l,
      condition: tryParseJson(l.condition),
      config: tryParseJson(l.config),
    })),
    mappings: (q.mappings || []).map((m: any) => ({
      ...m,
      applicabilityRule: tryParseJson(m.applicabilityRule),
    })),
  };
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
    for (const key of ['config', 'validation', 'applicabilityRule']) {
      if (payload[key] && typeof payload[key] === 'object') {
        payload[key] = JSON.stringify(payload[key]);
      }
    }
    if (payload.parentLinks) payload.parentLinks = serializeLinkInputs(payload.parentLinks);
    if (payload.childLinks) payload.childLinks = serializeLinkInputs(payload.childLinks);
    const res = await firstValueFrom(this.grpcService.CreateInsurerMedicalQuestion(payload));
    return { ...res, question: deserializeInsurerQuestion(res?.question) };
  }

  async getById(id: string) {
    const res = await firstValueFrom(this.grpcService.GetInsurerMedicalQuestion({ id }));
    return { ...res, question: deserializeInsurerQuestion(res?.question) };
  }

  async list(query: ListInsurerMedicalQuestionsQueryDto) {
    const res = await firstValueFrom(this.grpcService.ListInsurerMedicalQuestions(query));
    return {
      ...res,
      items: (res?.items || []).map(deserializeInsurerQuestion),
    };
  }

  async update(id: string, dto: UpdateInsurerMedicalQuestionDto) {
    const payload: any = { id, ...dto };
    for (const key of ['config', 'validation', 'applicabilityRule']) {
      if (payload[key] && typeof payload[key] === 'object') {
        payload[key] = JSON.stringify(payload[key]);
      }
    }
    if (payload.parentLinks) payload.parentLinks = serializeLinkInputs(payload.parentLinks);
    if (payload.childLinks) payload.childLinks = serializeLinkInputs(payload.childLinks);
    const res = await firstValueFrom(this.grpcService.UpdateInsurerMedicalQuestion(payload));
    return { ...res, question: deserializeInsurerQuestion(res?.question) };
  }

  async delete(id: string) {
    return firstValueFrom(this.grpcService.DeleteInsurerMedicalQuestion({ id }));
  }
}
