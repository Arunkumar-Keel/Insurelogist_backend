import { Inject, Injectable } from '@nestjs/common';
import { CreateVaahanDto } from './dto/vahaan.dto';
import { firstValueFrom, Observable } from 'rxjs';
import type { ClientGrpc } from '@nestjs/microservices';
import { Vaahan } from './interface/vaahan.interface';

interface IApiEngineServiceGrpc {

    createVaahan(data: CreateVaahanDto, meta?: Record<string, any>): Observable<Vaahan>;
    getVaahanByVehicleNo(data: { vehicleno: string },meta?: Record<string, any>,): Observable<Vaahan>;
}
@Injectable()
export class VahaanService {
    private grpcService: IApiEngineServiceGrpc;

    constructor(@Inject('ORCHESTRATION_SVC') private readonly client: ClientGrpc) { }

    onModuleInit() {
        this.grpcService = this.client.getService<IApiEngineServiceGrpc>('OrchestrationService');
    }


    async createVaahan(dto: CreateVaahanDto, meta?: Record<string, any>) {
        return await firstValueFrom(this.grpcService.createVaahan(dto));
    }

    async getVaahanByVehicleNo(vehicleno: string, meta?: Record<string, any>) {
        return await firstValueFrom(this.grpcService.getVaahanByVehicleNo({ vehicleno }, meta));
    }

}
