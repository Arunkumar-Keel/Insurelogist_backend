import { Inject, Injectable } from '@nestjs/common';
import { firstValueFrom, Observable } from 'rxjs';
import { transformFnDictionary } from './interface/transform-fn-dictionary.interface';
import type { ClientGrpc } from '@nestjs/microservices';


interface IApiEngineServiceGrpc {
   getTransformFnDictionary(data: { id: string }): Observable<transformFnDictionary>;
   
}
@Injectable()
export class TransformFnDictionaryService {
   private grpcService: IApiEngineServiceGrpc;
  
    constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) { }
  
    onModuleInit() {
      this.grpcService = this.client.getService<IApiEngineServiceGrpc>('ApiEngineService');
    }
  
  
  async getTransformFnDictionary(id: string) {
      return await firstValueFrom(this.grpcService.getTransformFnDictionary({ id}));
    }
}
