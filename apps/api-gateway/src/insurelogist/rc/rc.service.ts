import { Inject, Injectable } from '@nestjs/common';
import { RawRcDto } from './dto/rc.dto';
import { firstValueFrom, Observable } from 'rxjs';
import { RawRc } from './interface/rc.interface';
import type { ClientGrpc } from '@nestjs/microservices';

interface IRCServiceGrpc {

  createRto(data: RawRcDto, meta?: Record<string, any>): Observable<RawRc>;
}

@Injectable()
export class RcService {
  private grpcService: IRCServiceGrpc;

  constructor(@Inject('INSURELOGIST') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<IRCServiceGrpc>('InsurelogistService');
  }

  async createRto(dto: RawRcDto, meta?: Record<string, any>) {
    const payload = {
      ...dto,
      meta,
    };
    return await firstValueFrom(this.grpcService.createRto(payload));

  }



}
