import { Inject, Injectable } from '@nestjs/common';
import { CreateSchemaBindingDto } from './dto/schema-binding.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { SchemaBinding } from './interface/schema-binding.interface';
import type { ClientGrpc } from '@nestjs/microservices';

interface IApiEngineServiceGrpc {

  createSchemaBinding(data: CreateSchemaBindingDto): Observable<SchemaBinding>;
}
@Injectable()
export class SchemaBindingService {
   private grpcService: IApiEngineServiceGrpc;
   
     constructor(@Inject('API_ENGINE') private readonly client: ClientGrpc) { }
   
     onModuleInit() {
       this.grpcService = this.client.getService<IApiEngineServiceGrpc>('ApiEngineService');
}
async createSchemaBinding(dto: CreateSchemaBindingDto) {
     return await firstValueFrom(this.grpcService.createSchemaBinding(dto));
   }
  }
