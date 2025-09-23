import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { Observable, firstValueFrom } from 'rxjs';
import { CreateMakeDto, UpdateMakeDto } from './dtos/motor-make.dto';
import { CreateModelDto, UpdateModelDto } from './dtos/motor-model.dto';
import { CreateVariantDto, UpdateVariantDto } from './dtos/motor-variant.dto';
import { VehicleMake } from './interfaces/motor-make.interface';
import { VehicleModel } from './interfaces/motor-model.interface';
import { VehicleVariant } from './interfaces/motor-variant.interface';
import { ParseVehicleResponseDto } from './dtos/motor-mmv.dto';
import { CreateBodyTypeDto, UpdateBodyTypeDto } from './dtos/motor-body-type.dto';
import { VehicleBodyType } from './interfaces/motor-body-type';
import { VehicleBodyStyle } from './interfaces/motor-body-style';
import { CreateBodyStyleDto, UpdateBodyStyleDto } from './dtos/motor-body-style.dto';
import { CreateInsurerDto, UpdateInsurerDto } from './dtos/insurer-master.dto';
import {  insurerMaster } from './interfaces/insurer-master.interface';
import { CreateKeyValueCategoryDto, ListCategoryFilterDto, UpdateKeyValueCategoryDto } from './dtos/motor-key-value.category.dto';
import { CategorykeyValue } from './interfaces/motor-category-key-value.interface';
import { CreateKeyValueStoreDto, SearchCategoryDto, UpdateKeyValueStoreDto } from './dtos/motor-key-value-store.dto';
import { KeyValueStore } from './interfaces/motor-key-value-store.interface';
import { CreateGeneralCountryDto, ListGeneralCountryDto, SearchGeneralCountryDto, UpdateGeneralCountryDto } from './dtos/motor-general-store.dto';
import { CountryValue } from './interfaces/motor-general-country.interface';
import { CreateGeneralStateDto, ListGeneralStateDto, SearchGeneralStateDto, UpdateGeneralStateDto } from './dtos/motor-general-state.dto';
import { StateValue } from './interfaces/motor-general-state.interface';
import { GeneralDistrict } from './interfaces/motor-general-district-value.interface';
import { CreateGeneralDistrictDto, ListGeneralDistrictDto, UpdateGeneralDistrictDto } from './dtos/motor-general-district.dto';
import { CreateGeneralBankDto, UpdateGeneralBankDto } from './dtos/general-bank.dto';
import { GeneralBankInterface } from './interfaces/general-bank.interface';

interface IMasterManagementServiceGrpc {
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


  createBodyStyle(data: CreateBodyStyleDto): Observable<VehicleBodyStyle>;
  getBodyStyle(data: { iplBodyStyleId: string }): Observable<VehicleBodyStyle>;
  listBodyStyles(data: { page: number; limit: number }): Observable<{
    items: VehicleBodyStyle[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  updateBodyStyle(data: { iplBodyStyleId: string } & UpdateModelDto): Observable<VehicleBodyStyle>;
  deleteBodyStyle(data: { iplBodyStyleId: string }): Observable<{}>;


  createBodyType(data: CreateBodyTypeDto): Observable<VehicleBodyType>;
  getBodyType(data: { iplBodyTypeId: string }): Observable<VehicleBodyType>;
  listBodyTypes(data: { page: number; limit: number }): Observable<{
    items: VehicleBodyType[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  updateBodyType(data: { iplBodyTypeId: string } & UpdateModelDto): Observable<VehicleBodyType>;
  deleteBodyType(data: { iplBodyTypeId: string }): Observable<{}>;



  createInsurer(data: CreateInsurerDto): Observable<insurerMaster>;
getInsurer(data: { iplInsurerId: string }): Observable<insurerMaster>;
listInsurers(data: { page: number; limit: number }): Observable<{
  items: insurerMaster[];
  totalItems: number;
  currentPage: number;
  totalPages: number;
}>;
updateInsurer(data: { iplInsurerId: string } & UpdateInsurerDto): Observable<insurerMaster>;
deleteInsurer(data: { iplInsurerId: string }): Observable<{}>;



   BulkUpload(data: { entity: string; filename: string; file: Buffer }): Observable<{
    success: boolean;
    message: string;
    insertedCount: number;
  }>;


  createKeyValueCategory(data: CreateKeyValueCategoryDto): Observable<CategorykeyValue>;
  listCategoryKeyValue(data: {}): Observable<{ items: CategorykeyValue[] }>;
  getCategoryKeyValue(data: { id: string }): Observable<CategorykeyValue>;
  listCategoryValue(data: { page: number; limit: number; categoryName?: string }): Observable<{ items: CategorykeyValue[]; total: number }>;
  updateCategoryKeyValue(data: { id: string } & UpdateKeyValueCategoryDto): Observable<CategorykeyValue>;
  deleteCategoryKeyValue(data: { id: string }): Observable<{}>;


  createKeyValueStore(data: CreateKeyValueStoreDto): Observable<KeyValueStore>;
  listKeyValueStore(data: {}): Observable<{ items: KeyValueStore[] }>;
  getKeyValueStore(data: { id: string }): Observable<KeyValueStore>;
  listKeyValueStorePaginated(data: { page: number; limit: number; categoryId?: string; keyName?: string; }): Observable<{ items: KeyValueStore[]; total: number; }>;
  updateKeyValueStore(data: { id: string } & UpdateKeyValueStoreDto): Observable<KeyValueStore>;
  deleteKeyValueStore(data: { id: string }): Observable<{}>;
  keyValueStoreSearch(data: SearchCategoryDto): Observable<{ items: SearchCategoryDto[]; total: number }>;


  createGeneralCountry(data: CreateGeneralCountryDto): Observable<CountryValue>;
  listGeneralCountries(filter?: { search?: string; active?: boolean; page?: number; limit?: number }): Observable<CountryValue[]>;
  getGeneralCountry(data: { id: string }): Observable<CountryValue>;
  updateGeneralCountry(data: { id: string } & UpdateGeneralCountryDto): Observable<CountryValue>;
  deleteGeneralCountry(data: { id: string }): Observable<{}>;
  countrySearch(data: SearchGeneralCountryDto): Observable<{ items: SearchGeneralCountryDto[]; total: number }>;
  listCountryAll(data: {}): Observable<{ items: CountryValue[] }>;


  createGeneralState(data: CreateGeneralStateDto): Observable<StateValue>;
  listGeneralState(filter?: { search?: string; active?: boolean; page?: number; limit?: number }): Observable<StateValue[]>;
  getGeneralState(data: { id: string }): Observable<StateValue>;
  updateGeneralState(data: { id: string } & UpdateGeneralStateDto): Observable<StateValue>;
  deleteGeneralState(data: { id: string }): Observable<{}>;
  listStateAll(data: {}): Observable<{ items: StateValue[] }>;
  stateSearch(data: SearchGeneralStateDto): Observable<{ items: SearchGeneralStateDto[]; total: number }>;


 createGeneralDistrict(data: CreateGeneralDistrictDto): Observable<GeneralDistrict>;
  listGeneralDistrict(filter?: { search?: string; active?: boolean; page?: number; limit?: number }): Observable<GeneralDistrict[]>;
  getGeneralDistrict(data: { id: string }): Observable<GeneralDistrict>;
  updateGeneralDistrict(data: { id: string } & UpdateGeneralDistrictDto): Observable<GeneralDistrict>;
  deleteGeneralDistrict(data: { id: string }): Observable<{}>;
  listDistrictAll(data: {}): Observable<{ items: GeneralDistrict[] }>;



    createGeneralBank(data: CreateGeneralBankDto): Observable<GeneralBankInterface>;
  getGeneralBank(data: { iplBankId: string }): Observable<GeneralBankInterface>;
  listGeneralBank(data: { page: number; limit: number }): Observable<{
    items: GeneralBankInterface[];
    totalItems: number;
    currentPage: number;
    totalPages: number;
  }>;

  updateGeneralBank(data: { iplBankId: string } & UpdateGeneralBankDto): Observable<GeneralBankInterface>;
  deleteGeneralBank(data: { iplBankId: string }): Observable<{}>;

}

@Injectable()
export class MasterManagementService implements OnModuleInit {
  private grpcService: IMasterManagementServiceGrpc;

  constructor(@Inject('MASTER_MANAGEMENT') private readonly client: ClientGrpc) { }

  onModuleInit() {
    this.grpcService = this.client.getService<IMasterManagementServiceGrpc>('MasterManagementService');
  }

  async createMake(dto: CreateMakeDto) {
    return await firstValueFrom(this.grpcService.createMake(dto));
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
    return await firstValueFrom(
      this.grpcService.deleteMake({ iplMakeId })
    );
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
    return await firstValueFrom(this.grpcService.deleteVariant({ iplVariantId }));
  }

  async parseVehicle(query: string, top_k = 1): Promise<ParseVehicleResponseDto> {
    const mmvs = await firstValueFrom(this.grpcService.parseVehicle({ query, top_k }));

    return mmvs;
  }

  async createBodyStyle(dto: CreateBodyStyleDto) {
    return await firstValueFrom(this.grpcService.createBodyStyle(dto));
  }

  async getBodyStyle(iplBodyStyleId: string) {
    return await firstValueFrom(this.grpcService.getBodyStyle({ iplBodyStyleId }));
  }

  async updateBodyStyle(dto: UpdateBodyStyleDto & { iplBodyStyleId: string }) {
    return await firstValueFrom(this.grpcService.updateBodyStyle(dto));
  }


  async listBodyStyles(pagination: { page: number; limit: number }) {
    const res = await firstValueFrom(
      this.grpcService.listBodyStyles({ page: pagination.page, limit: pagination.limit })
    );
    console.log('resssssssss', res)

    return {
      items: res.items,
      total: res.totalItems || res.items?.length,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }


  async deleteBodyStyle(iplBodyStyleId: string) {
    return await firstValueFrom(this.grpcService.deleteBodyStyle({ iplBodyStyleId }));
  }



  async createBodyType(dto: CreateBodyTypeDto) {
    return await firstValueFrom(this.grpcService.createBodyType(dto));
  }

  async getBodyType(iplBodyTypeId: string) {
    return await firstValueFrom(this.grpcService.getBodyType({ iplBodyTypeId }));
  }

  async updateBodyType(dto: UpdateBodyTypeDto & { iplBodyTypeId: string }) {
    return await firstValueFrom(this.grpcService.updateBodyType(dto));
  }


  async listBodyType(pagination: { page: number; limit: number }) {
    const res = await firstValueFrom(
      this.grpcService.listBodyStyles({ page: pagination.page, limit: pagination.limit })
    );

    return {
      items: res.items,
      total: res.totalItems || res.items?.length,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }
  async deleteBodyType(iplBodyTypeId: string) {
    return await firstValueFrom(this.grpcService.deleteBodyType({ iplBodyTypeId }));
  }

//-----------------insurer-Master--------------------------------------------------

    async createInsurerMaster(dto:CreateInsurerDto) {
    return await firstValueFrom(this.grpcService.createInsurer(dto));
  }

    async getInsurerMaster(iplInsurerId: string) {
    return await firstValueFrom(this.grpcService.getInsurer({ iplInsurerId }));
  }

  async updateInsurerMaster(dto: UpdateInsurerDto & { iplInsurerId: string }) {
    return await firstValueFrom(this.grpcService.updateInsurer(dto));
  }

    async listInsurerMaster(pagination: { page: number; limit: number }) {
    const res = await firstValueFrom(
      this.grpcService.listInsurers({ page: pagination.page, limit: pagination.limit })
    );

    return {
      items: res.items,
      total: res.totalItems || res.items?.length,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }
  async deleteInsurerMaster(iplInsurerId: string) {
    return await firstValueFrom(this.grpcService.deleteInsurer({ iplInsurerId }));
  }


  async bulkUpload(entity: string, file: Express.Multer.File) {
  const request = {
    entity,
    filename: file.originalname,
     file: Buffer.from(file.buffer)
  };

  return await firstValueFrom(this.grpcService.BulkUpload(request));
}
  async createKeyValueStore(dto: CreateKeyValueStoreDto) {
    return await firstValueFrom(this.grpcService.createKeyValueStore(dto));

  }
  async listKeyValueStore() {
    const res = await firstValueFrom(this.grpcService.listKeyValueStore({}));
    return res.items;
  }

  async getKeyValueStore(id: string) {
    return await firstValueFrom(this.grpcService.getKeyValueStore({ id }));
  }

  async listKeyValueStoreAll(page = 1, limit = 10, categoryId?: string, keyName?: string) {
    return await firstValueFrom(
      this.grpcService.listKeyValueStorePaginated({ page, limit, categoryId, keyName })
    );
  }
  async updateKeyValueStore(dto: UpdateKeyValueCategoryDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateKeyValueStore(dto));
  }

  async deleteCategoryValue(id: string) {
    return await firstValueFrom(
      this.grpcService.deleteCategoryKeyValue({ id })
    );
  }


  async createCategory(dto: CreateKeyValueCategoryDto) {
    return await firstValueFrom(this.grpcService.createKeyValueCategory(dto));

  }
  async listCategorykeyValue() {
    const res = await firstValueFrom(this.grpcService.listCategoryKeyValue({}));
    return res.items;
  }

  async getCategoryKeyValue(id: string) {
    return await firstValueFrom(this.grpcService.getCategoryKeyValue({ id }));
  }
  async listCategoryValue(filterDto: ListCategoryFilterDto) {
    return await firstValueFrom(
      this.grpcService.listCategoryValue(filterDto)
    );
  }
  async updateCategoryKeyValue(dto: UpdateKeyValueCategoryDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateCategoryKeyValue(dto));
  }

  async deleteKeyValueStore(id: string) {
    return await firstValueFrom(
      this.grpcService.deleteKeyValueStore({ id })
    );
  }

  async keyValueStoreSearch(searchDto: SearchCategoryDto) {
    return await firstValueFrom(
      this.grpcService.keyValueStoreSearch(searchDto)
    );

  }
  async createGeneralCountry(dto: CreateGeneralCountryDto) {
    return await firstValueFrom(this.grpcService.createGeneralCountry(dto));
  }

  async listCountryAll() {
    const res = await firstValueFrom(this.grpcService.listCountryAll({}));
    return res.items;
  }

  async getCountry(id: string) {
    return await firstValueFrom(this.grpcService.getGeneralCountry({ id }));
  }
  async listCountry(filterDto: ListGeneralCountryDto) {
    return await firstValueFrom(
      this.grpcService.listGeneralCountries(filterDto)
    );
  }

  async updateCountry(dto: UpdateGeneralCountryDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateGeneralCountry(dto));
  }

  async deleteCountry(id: string) {
    return await firstValueFrom(
      this.grpcService.deleteGeneralCountry({ id })
    );
  }

  async countrySearch(searchDto: SearchCategoryDto) {
    return await firstValueFrom(
      this.grpcService.countrySearch(searchDto)
    );

  }


  async createGeneralState(dto: CreateGeneralStateDto) {
    return await firstValueFrom(this.grpcService.createGeneralState(dto));
  }

  async listStateAll() {
    const res = await firstValueFrom(this.grpcService.listStateAll({}));
    return res.items;
  }

  async getState(id: string) {
    return await firstValueFrom(this.grpcService.getGeneralState({ id }));
  }
  async listState(filterDto: ListGeneralStateDto) {
    return await firstValueFrom(
      this.grpcService.listGeneralState(filterDto)
    );
  }

  async updateState(dto: UpdateGeneralCountryDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateGeneralState(dto));
  }

  async deleteState(id: string) {
    return await firstValueFrom(
      this.grpcService.deleteGeneralState({ id })
    );
  }
  async stateSearch(searchDto: SearchGeneralStateDto) {
    return await firstValueFrom(
      this.grpcService.stateSearch(searchDto)
    );

  }

   async createGeneralDistrict(dto: CreateGeneralDistrictDto) {
    return await firstValueFrom(this.grpcService.createGeneralDistrict(dto));
  }

  async listDistrictAll() {
    const res = await firstValueFrom(this.grpcService.listDistrictAll({}));
    return res.items;
  }

  async getDistrict(id: string) {
    return await firstValueFrom(this.grpcService.getGeneralDistrict({ id }));
  }
  async listDistrict(filterDto: ListGeneralDistrictDto) {
    return await firstValueFrom(
      this.grpcService.listGeneralDistrict(filterDto)
    );
  }

  async updateDistrict(dto: UpdateGeneralDistrictDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateGeneralDistrict(dto));
  }

  async deleteDistrict(id: string) {
    return await firstValueFrom(
      this.grpcService.deleteGeneralDistrict({ id })
    );
  }

//---------------------------------------General Bank --------------------------------

async createGeneralBank(dto: CreateGeneralBankDto) {
    return await firstValueFrom(this.grpcService.createGeneralBank(dto));
  }

  async getGeneralBank(iplBankId: string) {
    return await firstValueFrom(this.grpcService.getGeneralBank({ iplBankId }));
  }

  async updateGeneralBank(dto: UpdateGeneralBankDto & { iplBankId: string }) {
    return await firstValueFrom(this.grpcService.updateGeneralBank(dto));
  }


  async listGeneralBank(pagination: { page: number; limit: number }) {
    const res = await firstValueFrom(
      this.grpcService.listGeneralBank({ page: pagination.page, limit: pagination.limit })
    );

    return {
      items: res.items,
      total: res.totalItems || res.items?.length,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }
  async deleteGeneralBank(iplBankId: string) {
    return await firstValueFrom(this.grpcService.deleteGeneralBank({ iplBankId }));
  }
}