import { Inject, Injectable } from '@nestjs/common';
import {  CreateInsurerAddonsDto } from './dto/insurer-addon.dto';
import type { ClientGrpc } from '@nestjs/microservices';
import { firstValueFrom, Observable } from 'rxjs';
import { InsurerAddonsValue } from './interface/insurer-addon.interface';

interface IMotorInsuranceServiceGrpc {
  CreateInsurerAddon(data: CreateInsurerAddonsDto): Observable<InsurerAddonsValue>;


}
@Injectable()
export class InsurerAddonService {
  private grpcService: IMotorInsuranceServiceGrpc;


  constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) { }
  onModuleInit() {
    this.grpcService = this.client.getService<IMotorInsuranceServiceGrpc>('MotorInsuranceService');
  }
  async CreateInsurerAddon(dto: CreateInsurerAddonsDto) {
    return await firstValueFrom(this.grpcService.CreateInsurerAddon(dto));

  }
}
