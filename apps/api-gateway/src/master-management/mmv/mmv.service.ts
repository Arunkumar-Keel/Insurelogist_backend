import { Inject, Injectable } from '@nestjs/common';
import { Observable, firstValueFrom } from "rxjs";
import type { ClientGrpc } from "@nestjs/microservices";
import { CreateMakeDto, UpdateMakeDto } from "./dtos/motor-make.dto";
import { CreateModelDto, UpdateModelDto } from "./dtos/motor-model.dto";
import { CreateVariantDto, UpdateVariantDto } from "./dtos/motor-variant.dto";
import { ParseVehicleResponseDto } from "./dtos/motor-mmv.dto";
import { VehicleMake } from './interfaces/motor-make.interface';
import { VehicleModel } from './interfaces/motor-model.interface';
import { VehicleVariant } from './interfaces/motor-variant.interface';

interface IMMVServiceGrpc {
      createMake(data: CreateMakeDto): Observable<VehicleMake>;
      getMake(data: { iplMakeId: string }): Observable<VehicleMake>;
      listMakes(data: {}): Observable<{ items: VehicleMake[] }>;
      updateMake(data: { iplMakeId: string } & UpdateMakeDto): Observable<VehicleMake>;
      deleteMake(data: { iplMakeId: string }): Observable<{}>;
    
      createModel(data: CreateModelDto): Observable<VehicleModel>;
      getModel(data: { iplModelId: string }): Observable<VehicleModel>;
      listModels(data: {}): Observable<{ items: VehicleModel[] }>;
      updateModel(data: { iplModelId: string } & UpdateModelDto): Observable<VehicleModel>;
      deleteModel(data: { iplModelId: string }): Observable<{}>;
    
      createVariant(data: CreateVariantDto): Observable<VehicleVariant>;
      getVariant(data: { iplVariantId: string }): Observable<VehicleVariant>;
      listVariants(data: {}): Observable<{ items: VehicleVariant[] }>;
      updateVariant(data: { iplVariantId: string } & UpdateVariantDto): Observable<VehicleVariant>;
      deleteVariant(data: { iplVariantId: string }): Observable<{}>;
    
      parseVehicle(data: { query: string; top_k?: number }): Observable<ParseVehicleResponseDto>;
}

@Injectable()
export class MmvService {
  private grpcService: IMMVServiceGrpc;

  constructor(
    @Inject("MASTER_MANAGEMENT") private readonly client: ClientGrpc
  ) {}

  onModuleInit() {
    this.grpcService = this.client.getService<IMMVServiceGrpc>(
      "MasterManagementService"
    );
  }

  async createMake(dto: CreateMakeDto) {
    const make = await firstValueFrom(this.grpcService.createMake(dto));    
    return make;
  }

  async getMake(iplMakeId: string) {
    return await firstValueFrom(this.grpcService.getMake({ iplMakeId }));
  }

  async updateMake(dto: UpdateMakeDto & { iplMakeId: string }) {
    return await firstValueFrom(this.grpcService.updateMake(dto));
  }

  async listMakes() {
    const res = await firstValueFrom(this.grpcService.listMakes({}));
    return res.items;
  }

  async deleteMake(iplMakeId: string) {
    return await firstValueFrom(this.grpcService.deleteMake({ iplMakeId }));
  }

  async createModel(dto: CreateModelDto) {
    return await firstValueFrom(this.grpcService.createModel(dto));
  }

  async getModel(iplModelId: string) {
    return await firstValueFrom(this.grpcService.getModel({ iplModelId }));
  }

  async updateModel(dto: UpdateModelDto & { iplModelId: string }) {
    return await firstValueFrom(this.grpcService.updateModel(dto));
  }

  async listModels() {
    const res = await firstValueFrom(this.grpcService.listModels({}));
    return res.items;
  }

  async deleteModel(iplModelId: string) {
    return await firstValueFrom(this.grpcService.deleteModel({ iplModelId }));
  }

  async createVariant(dto: CreateVariantDto) {
    return await firstValueFrom(this.grpcService.createVariant(dto));
  }

  async getVariant(iplVariantId: string) {
    return await firstValueFrom(this.grpcService.getVariant({ iplVariantId }));
  }

  async updateVariant(dto: UpdateVariantDto & { iplVariantId: string }) {
    return await firstValueFrom(this.grpcService.updateVariant(dto));
  }

  async listVariants() {
    const res = await firstValueFrom(this.grpcService.listVariants({}));
    return res.items;
  }

  async deleteVariant(iplVariantId: string) {
    return await firstValueFrom(
      this.grpcService.deleteVariant({ iplVariantId })
    );
  }

  async parseVehicle(
    query: string,
    top_k = 1
  ): Promise<ParseVehicleResponseDto> {
    const mmvs = await firstValueFrom(
      this.grpcService.parseVehicle({ query, top_k })
    );

    return mmvs;
  }
}
