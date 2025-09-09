import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { Observable } from 'rxjs';
import { CreateMakeDto, UpdateMakeDto} from './dtos/motor-make.dto';
import { CreateModelDto, UpdateModelDto} from './dtos/motor-model.dto';
import { CreateVariantDto, UpdateVariantDto } from './dtos/motor-variant.dto';
import { VehicleMake } from './interfaces/motor-make.interface';
import { VehicleModel } from './interfaces/motor-model.interface';
import { VehicleVariant } from './interfaces/motor-variant.interface';

interface IMasterManagementServiceGrpc {
  createMake(data: CreateMakeDto): Observable<VehicleMake>;
  getMake(data: { iplMakeId: string }): Observable<VehicleMake>;
  listMakes(): Observable<{ items: VehicleMake[] }>;
  updateMake(data: { iplMakeId: string } & UpdateMakeDto): Observable<VehicleMake>;
  deleteMake(data: { iplMakeId: string }): Observable<{}>;

  createModel(data: CreateModelDto): Observable<VehicleModel>;
  getModel(data: { iplModelId: string }): Observable<VehicleModel>;
  listModels(): Observable<{ items: VehicleModel[] }>;
  updateModel(data: { iplModelId: string } & UpdateModelDto): Observable<VehicleModel>;
  deleteModel(data: { iplModelId: string }): Observable<{}>;

  createVariant(data: CreateVariantDto): Observable<VehicleVariant>;
  getVariant(data: { iplVariantId: string }): Observable<VehicleVariant>;
  listVariants(): Observable<{ items: VehicleVariant[] }>;
  updateVariant(data: { iplVariantId: string } & UpdateVariantDto): Observable<VehicleVariant>;
  deleteVariant(data: { iplVariantId: string }): Observable<{}>;
}

@Injectable()
export class MasterManagementService implements OnModuleInit {
  private grpcService: IMasterManagementServiceGrpc;

  constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
  }

  // Make
  createMake(dto: CreateMakeDto) { return this.grpcService.createMake(dto).toPromise(); }
  getMake(iplMakeId: string) { return this.grpcService.getMake({ iplMakeId }).toPromise(); }
//   listMakes() { return this.grpcService.listMakes().toPromise().then(res => res.items); }
  updateMake(dto: UpdateMakeDto & { iplMakeId: string }) { return this.grpcService.updateMake(dto).toPromise(); }
  deleteMake(iplMakeId: string) { return this.grpcService.deleteMake({ iplMakeId }).toPromise(); }

  // Model
  createModel(dto: CreateModelDto) { return this.grpcService.createModel(dto).toPromise(); }
  getModel(iplModelId: string) { return this.grpcService.getModel({ iplModelId }).toPromise(); }
//   listModels() { return this.grpcService.listModels().toPromise().then(res => res.items); }
  updateModel(dto: UpdateModelDto & { iplModelId: string }) { return this.grpcService.updateModel(dto).toPromise(); }
  deleteModel(iplModelId: string) { return this.grpcService.deleteModel({ iplModelId }).toPromise(); }

  // Variant
  createVariant(dto: CreateVariantDto) { return this.grpcService.createVariant(dto).toPromise(); }
  getVariant(iplVariantId: string) { return this.grpcService.getVariant({ iplVariantId }).toPromise(); }
//   listVariants() { return this.grpcService.listVariants().toPromise().then(res => res.items); }
  updateVariant(dto: UpdateVariantDto & { iplVariantId: string }) { return this.grpcService.updateVariant(dto).toPromise(); }
  deleteVariant(iplVariantId: string) { return this.grpcService.deleteVariant({ iplVariantId }).toPromise(); }
}
