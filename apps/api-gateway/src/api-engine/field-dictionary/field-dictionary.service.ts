import { Inject, Injectable } from '@nestjs/common';
import { FieldDictionaryDto } from './dto/field-dictionary.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { FieldDictionary } from './interface/field-dictionary.interface';
import type { ClientGrpc } from '@nestjs/microservices';

interface IApiEngineServiceGrpc {

  createFieldDictionary(data: FieldDictionaryDto): Observable<FieldDictionary>;
  getFieldDictionary(data: { id: string }): Observable<FieldDictionary>;
  
}
@Injectable()
export class FieldDictionaryService {
  private grpcService: IApiEngineServiceGrpc;

  constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<IApiEngineServiceGrpc>('ApiEngineService');
  }


  async createFieldDictionary(dto: FieldDictionaryDto) {
     const payload = {
  ...dto,
  constraints: dto.constraints ? JSON.stringify(dto.constraints) : JSON.stringify({}),
   widgetOptions: dto.widgetOptions ? JSON.stringify(dto.widgetOptions) : JSON.stringify({}),

};
    return await firstValueFrom(this.grpcService.createFieldDictionary(payload));
  }

  async getFieldDictionary(id: string) {
    return await firstValueFrom(this.grpcService.getFieldDictionary({ id }));
  }

}
