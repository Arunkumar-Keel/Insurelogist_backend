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
import { CreateGeneralDistrictDto, ListGeneralDistrictDto, SearchGeneralDistrictDto, UpdateGeneralDistrictDto } from './dtos/motor-general-district.dto';
import { CreateGeneralPincodeDto, ListGeneralPincodeDto, UpdateGeneralPincodeDto,SearchGeneralPincodeDto } from './dtos/motor-general-pincode.dto';
import { GeneralPincodeValue } from './interfaces/motor-general-pincode.interface';
import { CreateGeneralCityDto, ListGeneralCityDto, SearchGeneralCityDto, UpdateGeneralCityDto } from './dtos/motor-general-city.dto';
import { CityValue } from './interfaces/motor-general-city.interface';
import { CreateRTODto, ListRTODto, SearchGeneralRTODto, UpdateRTODto } from './dtos/motor-rto.dto';
import { RTOValue } from './interfaces/motor-rto.interface';
import { CreateGeneralKeyValueCategoryDto, ListGeneralKeyValueCategoryFilterDto, UpdateGeneralKeyValueCategoryDto } from './dtos/motor-general-key-value-category.dto';
import { GeneralkeyValueCategory } from './interfaces/motor-general-key-value-category.interface';
import { GeneralKeyValueStore } from './interfaces/general-key-value-store.interface';
import { CreateGeneralKeyValueStoreDto, SearchGeneralKeyValueStoreDto } from './dtos/general-key-value-store.dto';
import { CreateGeneralBankDto, UpdateGeneralBankDto } from './dtos/general-bank.dto';
import { GeneralBankInterface } from './interfaces/general-bank.interface';
import { CreateBranchWithAddressDto, UpdateBranchWithAddressDto } from './dtos/branch-address-map.dto';
import { BranchWithAddress } from './interfaces/branch-address-map.interface';
import { CreateGeneralFinancerListDto, SearchGeneralFinancerListDto, UpdateGeneralFinancerListDto } from './dtos/general-financer-list-master.dto';
import {  GeneralFinancerList } from './interfaces/general-financer-list.interface';
import { CreateAddonsDto, SearchAddonsDto, UpdateAddonsDto } from './dtos/addons.dto';
import { GeneralAddonsValue } from './interfaces/general-addons.interface';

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
  districtSearch(data: SearchGeneralDistrictDto): Observable<{ items: SearchGeneralDistrictDto[]; total: number }>;


  createGeneralPincode(data: CreateGeneralPincodeDto): Observable<GeneralPincodeValue>;
  listGeneralPincode(filter?: { search?: string; active?: boolean; page?: number; limit?: number }): Observable<GeneralPincodeValue[]>;
  getGeneralPincode(data: { id: string }): Observable<GeneralPincodeValue>;
  updateGeneralPincode(data: { id: string } & UpdateGeneralPincodeDto): Observable<GeneralPincodeValue>;
  deleteGeneralPincode(data: { id: string }): Observable<{}>;
  listPincodeAll(data: {}): Observable<{ items: GeneralPincodeValue[] }>;
  pincodeSearch(data: SearchGeneralPincodeDto): Observable<{ items: SearchGeneralPincodeDto[]; total: number }>;

  createGeneralCity(data: CreateGeneralCityDto): Observable<CityValue>;
  listGeneralCity(filter?: { search?: string; active?: boolean; page?: number; limit?: number }): Observable<CityValue[]>;
  getGeneralCity(data: { id: string }): Observable<CityValue>;
  updateGeneralCity(data: { id: string } & UpdateGeneralCityDto): Observable<CityValue>;
  deleteGeneralCity(data: { id: string }): Observable<{}>;
  listCityAll(data: {}): Observable<{ items: CityValue[] }>;
  citySearch(data: SearchGeneralCityDto): Observable<{ items: SearchGeneralCityDto[]; total: number }>;

  CreateRTO(data: CreateRTODto): Observable<RTOValue>;
  ListRTO(filter?: { search?: string; active?: boolean; page?: number; limit?: number }): Observable<RTOValue[]>;
  GetRTO(data: { id: string }): Observable<RTOValue>;
  UpdateRTO(data: { id: string } & UpdateRTODto): Observable<RTOValue>;
  DeleteRTO(data: { id: string }): Observable<{}>;
  ListRTOAll(data: {}): Observable<{ items: RTOValue[] }>;
  RTOSearch(data: SearchGeneralRTODto): Observable<{ items: SearchGeneralRTODto[]; total: number }>;

  createGeneralKeyValueCategory(data: CreateGeneralKeyValueCategoryDto): Observable<GeneralkeyValueCategory>;
  listGeneralKeyValueCategoryAll(data: {}): Observable<{ items: GeneralkeyValueCategory[] }>;
  getGeneralKeyValueCategory(data: { id: string }): Observable<GeneralkeyValueCategory>;
  listGeneralKeyValueCategory(data: { page: number; limit: number; categoryName?: string }): Observable<{ items: GeneralkeyValueCategory[]; total: number }>;
  updateGeneralKeyValueCategory(data: { id: string } & UpdateGeneralKeyValueCategoryDto): Observable<GeneralkeyValueCategory>;
  deleteGeneralKeyValueCategory(data: { id: string }): Observable<{}>;


  createGeneralKeyValueStore(data: CreateGeneralKeyValueStoreDto): Observable<GeneralKeyValueStore>;
  listGeneralKeyValueStore(data: {}): Observable<{ items: GeneralKeyValueStore[] }>;
  getGeneralKeyValueStore(data: { id: string }): Observable<GeneralKeyValueStore>;
  listGeneralKeyValueStoreAll(data: { page: number; limit: number; categoryId?: string; keyName?: string; }): Observable<{ items: GeneralKeyValueStore[]; total: number; }>;
  updateGeneralKeyValueStore(data: { id: string } & UpdateKeyValueStoreDto): Observable<GeneralKeyValueStore>;
  deleteGeneralKeyValueStore(data: { id: string }): Observable<{}>;
  GeneralKeyValueStoreSearch(data: SearchGeneralKeyValueStoreDto): Observable<{ items: SearchGeneralKeyValueStoreDto[]; total: number }>;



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


    createBranch(data: CreateBranchWithAddressDto): Observable<BranchWithAddress>;
getBranch(data: { iplBankBranchId: string }): Observable<BranchWithAddress>;
listBranches(data: { page: number; limit: number }): Observable<{
  items: BranchWithAddress[];
  totalItems: number;
  currentPage: number;
  totalPages: number;
}>;
updateBankBranch(data: { iplBankBranchId: string } & UpdateBranchWithAddressDto): Observable<BranchWithAddress>;
deleteBankBranch(data: { iplBankBranchId: string }): Observable<{}>;

  

  
  
  CreateGeneralFinancerListMaster(data: CreateGeneralFinancerListDto): Observable<GeneralFinancerList>;
  ListGeneralFinancerListMasterAll(data: {}): Observable<{ items: GeneralFinancerList[] }>;
  GetGeneralFinancerListMaster(data: { id: string }): Observable<GeneralFinancerList>;
  ListGeneralFinancerListMaster(data: { page: number; limit: number; categoryId?: string; keyName?: string; }): Observable<{ items: GeneralFinancerList[]; total: number; }>;
  updateGeneralFinancerListMaster(data: { id: string } & UpdateGeneralFinancerListDto): Observable<GeneralFinancerList>;
  deleteGeneralFinancerListMaster(data: { id: string }): Observable<{}>;
  SearchGeneralFinancerListMaster(data: SearchGeneralFinancerListDto): Observable<{ items: SearchGeneralFinancerListDto[]; total: number }>;

  CreateGeneralAddons(data: CreateAddonsDto): Observable<GeneralAddonsValue>;
  ListGeneralAddonsAll(data: {}): Observable<{ items: GeneralAddonsValue[] }>;
  GetGeneralAddons(data: { id: string }): Observable<GeneralAddonsValue>;
  listGeneralAddons(data: { page: number; limit: number; categoryId?: string; keyName?: string; }): Observable<{ items: GeneralAddonsValue[]; total: number; }>;
  updateGeneralAddons(data: { id: string } & UpdateAddonsDto): Observable<GeneralAddonsValue>;
  deleteGeneralAddons(data: { id: string }): Observable<{}>;
  SearchGeneralAddons(data: SearchAddonsDto): Observable<{ items: SearchAddonsDto[]; total: number }>;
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
      items: res.items || [],
      total: res.totalItems || 0,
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
      items: res.items || [],
      total: res.totalItems || 0,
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

  async updateState(dto: UpdateGeneralStateDto & { id: string }) {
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
  async districtSearch(searchDto: SearchGeneralDistrictDto) {
    return await firstValueFrom(
      this.grpcService.districtSearch(searchDto)
    );

  }
  async createGeneralPincode(dto: CreateGeneralPincodeDto) {
    return await firstValueFrom(this.grpcService.createGeneralPincode(dto));
  }

  async listPincodeAll() {
    const res = await firstValueFrom(this.grpcService.listPincodeAll({}));
    return res.items;
  }

  async getPincode(id: string) {
    return await firstValueFrom(this.grpcService.getGeneralPincode({ id }));
  }
  async listPincode(filterDto: ListGeneralPincodeDto) {
    return await firstValueFrom(
      this.grpcService.listGeneralPincode(filterDto)
    );
  }

  async updatePincode(dto: UpdateGeneralPincodeDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateGeneralPincode(dto));
  }

  async deletePincode(id: string) {
    return await firstValueFrom(
      this.grpcService.deleteGeneralPincode({ id })
    );
  }
async pincodeSearch(searchDto: SearchGeneralPincodeDto) {
    return await firstValueFrom(
      this.grpcService.pincodeSearch(searchDto)
    );

  }
  async createGeneralCity(dto: CreateGeneralCityDto) {
    return await firstValueFrom(this.grpcService.createGeneralCity(dto));
  }

  async listCityAll() {
    const res = await firstValueFrom(this.grpcService.listCityAll({}));
    return res.items;
  }

  async getCity(id: string) {
    return await firstValueFrom(this.grpcService.getGeneralCity({ id }));
  }
  async listCity(filterDto: ListGeneralCityDto) {
    return await firstValueFrom(
      this.grpcService.listGeneralCity(filterDto)
    );
  }

  async updateCity(dto: UpdateGeneralCityDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateGeneralCity(dto));
  }

  async deleteCity(id: string) {
    return await firstValueFrom(
      this.grpcService.deleteGeneralCity({ id })
    );
  }
  async citySearch(searchDto: SearchGeneralCityDto) {
    return await firstValueFrom(
      this.grpcService.citySearch(searchDto)
    );

  }

  async createRTO(dto: CreateRTODto) {
    return await firstValueFrom(this.grpcService.CreateRTO(dto));
  }

  async listRTOAll() {
    const res = await firstValueFrom(this.grpcService.ListRTOAll({}));
    return res.items;
  }

  async getRTO(id: string) {
    return await firstValueFrom(this.grpcService.GetRTO({ id }));
  }
  async listRTO(filterDto: ListRTODto) {
    return await firstValueFrom(
      this.grpcService.ListRTO(filterDto)
    );
  }

  async updateRTO(dto: UpdateRTODto & { id: string }) {
    return await firstValueFrom(this.grpcService.UpdateRTO(dto));
  }

  async deleteRTO(id: string) {
    return await firstValueFrom(
      this.grpcService.DeleteRTO({ id })
    );
  }
  async RTOSearch(searchDto: SearchGeneralRTODto) {
    return await firstValueFrom(
      this.grpcService.RTOSearch(searchDto)
    );

  }

  async createGeneralKeyValueCategory(dto: CreateKeyValueCategoryDto) {
    return await firstValueFrom(this.grpcService.createGeneralKeyValueCategory(dto));

  }
  async listGeneralKeyValueCategoryAll() {
    const res = await firstValueFrom(this.grpcService.listGeneralKeyValueCategoryAll({}));
    return res.items;
  }

  async getGeneralKeyValueCategory(id: string) {
    return await firstValueFrom(this.grpcService.getGeneralKeyValueCategory({ id }));
  }
  async listGeneralKeyValueCategory(filterDto: ListGeneralKeyValueCategoryFilterDto) {
    return await firstValueFrom(
      this.grpcService.listGeneralKeyValueCategory(filterDto)
    );
  }
  async updateGeneralKeyValueCategory(dto: UpdateKeyValueCategoryDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateGeneralKeyValueCategory(dto));
  }

  async deleteGeneralKeyValueCategory(id: string) {
    return await firstValueFrom(
      this.grpcService.deleteGeneralKeyValueCategory({ id })
    );
  }
  async createGeneralKeyValueStore(dto: CreateGeneralKeyValueStoreDto) {
    return await firstValueFrom(this.grpcService.createGeneralKeyValueStore(dto));

  }
  
  async listGeneralKeyValueStore() {
    const res = await firstValueFrom(this.grpcService.listGeneralKeyValueStore({}));
    return res.items;
  }

  async getGeneralKeyValueStore(id: string) {
    return await firstValueFrom(this.grpcService.getGeneralKeyValueStore({ id }));
  }

  async listGeneralKeyValueStoreAll(page = 1, limit = 10, categoryId?: string, keyName?: string) {
    return await firstValueFrom(
      this.grpcService.listGeneralKeyValueStoreAll({ page, limit, categoryId, keyName })
    );
  }
  async updateGeneralKeyValueStore(dto: UpdateGeneralKeyValueCategoryDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateGeneralKeyValueStore(dto));
  }

  async deleteGeneralKeyStoreCategory(id: string) {
    return await firstValueFrom(
      this.grpcService.deleteGeneralKeyValueStore({ id })
    );
  }
  
 async GeneralkeyValueStoreSearch(searchDto: SearchGeneralKeyValueStoreDto) {
    return await firstValueFrom(
      this.grpcService.GeneralKeyValueStoreSearch(searchDto)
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

  //------------------------ Branch + Address ------------------------------------------------

  async createBranch(dto: CreateBranchWithAddressDto) {
    return await firstValueFrom(this.grpcService.createBranch(dto));
  }

  async getBranch(iplBankBranchId: string) {
    return await firstValueFrom(this.grpcService.getBranch({ iplBankBranchId }));
  }

  async updateBranch(dto: UpdateBranchWithAddressDto & { iplBankBranchId: string }) {
    return await firstValueFrom(this.grpcService.updateBankBranch(dto));
  }

  async listBranches(pagination: { page: number; limit: number }) {
    const res = await firstValueFrom(this.grpcService.listBranches({ page: pagination.page, limit: pagination.limit }));
    return {
      items: res.items || [],
      total: res.totalItems || 0,
      currentPage: res.currentPage || pagination.page,
      totalPages: res.totalPages || 1,
    };
  }

  async deleteBranch(iplBankBranchId: string) {
    return await firstValueFrom(this.grpcService.deleteBankBranch({ iplBankBranchId }));
  }


  

  async CreateGeneralFinancerListMaster(dto: CreateGeneralFinancerListDto) {
    return await firstValueFrom(this.grpcService.CreateGeneralFinancerListMaster(dto));

  }
  
  async ListGeneralFinancerListMasterAll() {
    const res = await firstValueFrom(this.grpcService.ListGeneralFinancerListMasterAll({}));
    return res.items;
  }

  async GetGeneralFinancerListMaster(id: string) {
    return await firstValueFrom(this.grpcService.GetGeneralFinancerListMaster({ id }));
  }

  async listGeneralFinancerListMaster(page = 1, limit = 10) {
    return await firstValueFrom(
      this.grpcService.ListGeneralFinancerListMaster({ page, limit })
    );
  }
  async updateGeneralFinancerListMaster(dto: UpdateGeneralFinancerListDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateGeneralFinancerListMaster(dto));
  }

  async deleteGeneralFinancerListMaster(id: string) {
    return await firstValueFrom(
      this.grpcService.deleteGeneralFinancerListMaster({ id })
    );
  }
  
 async GeneralFinancerListMasterSearch(searchDto: SearchGeneralKeyValueStoreDto) {
    return await firstValueFrom(
      this.grpcService.SearchGeneralFinancerListMaster(searchDto)
    );

  }

    async CreateGeneralAddons(dto: CreateAddonsDto) {
    return await firstValueFrom(this.grpcService.CreateGeneralAddons(dto));

  }
  
  async ListGeneralAddonsAll() {
    const res = await firstValueFrom(this.grpcService.ListGeneralAddonsAll({}));
    return res.items;
  }

  async GetGeneralAddons(id: string) {
    return await firstValueFrom(this.grpcService.GetGeneralAddons({ id }));
  }

  async listGeneralAddons(page = 1, limit = 10) {
    return await firstValueFrom(
      this.grpcService.listGeneralAddons({ page, limit })
    );
  }
  async updateGeneralAddons(dto: UpdateAddonsDto & { id: string }) {
    return await firstValueFrom(this.grpcService.updateGeneralAddons(dto));
  }

  async deleteGeneralAddons(id: string) {
    return await firstValueFrom(
      this.grpcService.deleteGeneralAddons({ id })
    );
  }
  
 async GeneralAddonsSearch(searchDto: SearchAddonsDto) {
    return await firstValueFrom(
      this.grpcService.SearchGeneralAddons(searchDto)
    );

  }
}