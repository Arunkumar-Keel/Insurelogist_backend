import { Controller } from '@nestjs/common';
import { GrpcMethod, RpcException } from '@nestjs/microservices';
import { MotorMasterService } from './motor-master.service';
import { CreateMakeDto, UpdateMakeDto } from './dtos/motor-make.dto';
import { CreateModelDto, UpdateModelDto } from './dtos/motor-model.dto';
import { CreateVariantDto, UpdateVariantDto } from './dtos/motor-variant.dto';
// import { BulkUploadService } from '@app/shared/uploads/bulk-upload/bulk-upload.service';
import { CreateBodyStyleDto, UpdateBodyStyleDto } from './dtos/motor-body-style.dto';
import { CreateBodyTypeDto, UpdateBodyTypeDto } from './dtos/motor-body-type.dto';
import { CreateInsurerDto, UpdateInsurerDto } from './dtos/insurer-master.dto';
import { CreateKeyValueCategoryDto, UpdateKeyValueCategoryDto } from './dtos/motor-key-value-category';
import { CreateKeyValueStoreDto, UpdateKeyValueStoreDto } from './dtos/motor-key-value-store';
import { CreateGeneralCountryDto, UpdateGeneralCountryDto } from './dtos/motor-general-country';
import { CreateGeneralStateDto } from './dtos/motor-general-state';
import { CreateGeneralDistrictDto, UpdateGeneralDistrictDto } from './dtos/motor-general-district';
import { CreateGeneralBankDto } from './dtos/general-bank.dto';
import { CreateBranchWithAddressDto, UpdateBranchWithAddressDto } from './dtos/branch-address-map.dto';

import { CreateGeneralCityDto, UpdateGeneralCityDto } from './dtos/motor-general-city';
import { CreateRTODto, UpdateRTODto } from './dtos/motor-rto';
import { CreateGeneralKeyValueCategoryDto, UpdateGeneralKeyValueCategoryDto } from './dtos/general-key-value-category';
import { CreateGeneralKeyValueStoreDto, UpdateGeneralKeyValueStoreDto } from './dtos/general-key-value-store';
import { CreateGeneralPincodeDto,UpdateGeneralPincodeDto } from './dtos/motor-general-pincode';
import { CreateGeneralFinancerListDto } from './dtos/general-financer-list-master';
import { CreateAddonsDto, UpdateAddonsDto } from './dtos/addons.dto';

@Controller()
export class MotorMasterController {
  constructor(private readonly vehicleService: MotorMasterService,
    // private readonly bulkUploadService: BulkUploadService,

  ) { }

  @GrpcMethod('MasterManagementService', 'CreateMake')
  async createMake(data: CreateMakeDto) {
    return this.vehicleService.createMake(data);
  }

  @GrpcMethod('MasterManagementService', 'GetMake')
  async getMake(data: { iplMakeId: string }) {
    return this.vehicleService.getMake(data.iplMakeId);
  }

  @GrpcMethod('MasterManagementService', 'UpdateMake')
  async updateMake(data: { iplMakeId: string } & UpdateMakeDto) {
    return this.vehicleService.updateMake(data);
  }

  @GrpcMethod('MasterManagementService', 'ListMakes')
  async listMakes(_: {}) {
    return this.vehicleService.listMakes();
  }

  @GrpcMethod('MasterManagementService', 'DeleteMake')
  deleteMake(data: { iplMakeId: string }) {
    this.vehicleService.deleteMake(data.iplMakeId); return {};
  }

  @GrpcMethod('MasterManagementService', 'CreateModel')
  async createModel(data: CreateModelDto) {
    return this.vehicleService.createModel(data);
  }

  @GrpcMethod('MasterManagementService', 'GetModel')
  async getModel(data: { iplModelId: string }) {
    return this.vehicleService.getModel(data.iplModelId);
  }

  @GrpcMethod('MasterManagementService', 'UpdateModel')
  async updateModel(data: { iplModelId: string } & UpdateModelDto) {
    return this.vehicleService.updateModel(data);
  }

  @GrpcMethod('MasterManagementService', 'ListModels')
  async listModels(_: {}) {
    return this.vehicleService.listModels();
  }

  @GrpcMethod('MasterManagementService', 'DeleteModel')
  async deleteModel(data: { iplModelId: string }) {
    await this.vehicleService.deleteModel(data.iplModelId);
    return {};
  }

  @GrpcMethod('MasterManagementService', 'CreateVariant')
  async createVariant(data: CreateVariantDto) {
    return this.vehicleService.createVariant(data);
  }

  @GrpcMethod('MasterManagementService', 'GetVariant')
  async getVariant(data: { iplVariantId: string }) {
    return this.vehicleService.getVariant(data.iplVariantId);
  }

  @GrpcMethod('MasterManagementService', 'UpdateVariant')
  async updateVariant(data: { iplVariantId: string } & UpdateVariantDto) {
    return this.vehicleService.updateVariant(data);
  }

  @GrpcMethod('MasterManagementService', 'ListVariants')
  async listVariants(_: {}) {
    return this.vehicleService.listVariants();
  }

  @GrpcMethod('MasterManagementService', 'DeleteVariant')
  async deleteVariant(data: { iplVariantId: string }) {
    await this.vehicleService.deleteVariant(data.iplVariantId);
    return {};
  }

  @GrpcMethod('MasterManagementService', 'ParseVehicle')
  async parseVehicle(data: { query: string; top_k?: number }) {
    const topK = data.top_k || 1;


    const mmvs = await this.vehicleService.parseVehicle(data.query, topK);

    return mmvs;
  }

  // ---------------- BODY STYLE ----------------
  @GrpcMethod('MasterManagementService', 'CreateBodyStyle')
  async createBodyStyle(data: CreateBodyStyleDto) {
    return this.vehicleService.createBodyStyle(data);
  }

  @GrpcMethod('MasterManagementService', 'GetBodyStyle')
  async getBodyStyle(data: { iplBodyStyleId: string }) {
    return this.vehicleService.getBodyStyle(data.iplBodyStyleId);
  }

  @GrpcMethod('MasterManagementService', 'UpdateBodyStyle')
  async updateBodyStyle(data: { iplBodyStyleId: string } & UpdateBodyStyleDto) {
    return this.vehicleService.updateBodyStyle(data);
  }

  @GrpcMethod('MasterManagementService', 'ListBodyStyles')
  async listBodyStyle(data: { page: number; limit: number }) {
    const page = data.page || 1;
    const limit = data.limit || 10;

    const { items, totalItems } = await this.vehicleService.listBodyStyle(page, limit);

    const totalPages = Math.ceil(totalItems / limit);

    return {
      items,
      totalItems,
      totalPages,
      currentPage: page,
    };
  }
  @GrpcMethod('MasterManagementService', 'DeleteBodyStyle')
  async deleteBodyStyle(data: { iplBodyStyleId: string }) {
    await this.vehicleService.deleteBodyStyle(data.iplBodyStyleId);
    return {};
  }

  // ---------------- BODY TYPE ----------------
  @GrpcMethod('MasterManagementService', 'CreateBodyType')
  async createBodyType(data: CreateBodyTypeDto) {
    return this.vehicleService.createBodyType(data);
  }

  @GrpcMethod('MasterManagementService', 'GetBodyType')
  async getBodyType(data: { iplBodyTypeId: string }) {
    return this.vehicleService.getBodyType(data.iplBodyTypeId);
  }

  @GrpcMethod('MasterManagementService', 'UpdateBodyType')
  async updateBodyType(data: { iplBodyTypeId: string } & UpdateBodyTypeDto) {
    return this.vehicleService.updateBodyType(data);
  }

  @GrpcMethod('MasterManagementService', 'ListBodyType')
  async listBodyType(data: { page: number; limit: number }) {
    const page = data.page || 1;
    const limit = data.limit || 10;

    const { items, totalItems } = await this.vehicleService.listBodyStyle(page, limit);

    const totalPages = Math.ceil(totalItems / limit);

    return {
      items,
      totalItems,
      totalPages,
      currentPage: page,
    };
  }
  @GrpcMethod('MasterManagementService', 'DeleteBodyType')
  async deleteBodyType(data: { iplBodyTypeId: string }) {
    await this.vehicleService.deleteBodyType(data.iplBodyTypeId);
    return {};
  }



  // ---------------- Insurer Master ----------------
  @GrpcMethod('MasterManagementService', 'CreateInsurer')
  async createInsurerMaster(data: CreateInsurerDto) {
    return this.vehicleService.createInsurerMaster
      (data);
  }

  @GrpcMethod('MasterManagementService', 'GetInsurer')
  async getInsurerMaster(data: { iplInsurerId: string }) {
    return this.vehicleService.getBodyType(data.iplInsurerId);
  }

  @GrpcMethod('MasterManagementService', 'UpdateInsurer')
  async updateInsurerMaster(data: { iplInsurerId: string } & UpdateInsurerDto) {
    return this.vehicleService.updateInsurerMaster(data);
  }

  @GrpcMethod('MasterManagementService', 'ListInsurers')
  async listInsurerMaster(data: { page: number; limit: number }) {
    const page = data.page || 1;
    const limit = data.limit || 10;

    const { items, totalItems } = await this.vehicleService.listInsurerMaster(page, limit);

    const totalPages = Math.ceil(totalItems / limit);

    return {
      items,
      totalItems,
      totalPages,
      currentPage: page,
    };
  }
  @GrpcMethod('MasterManagementService', 'DeleteInsurer')
  async deleteInsurerMaster(data: { iplInsurerId: string }) {
    await this.vehicleService.deleteInsurerMaster(data.iplInsurerId);
    return {};
  }


//  @GrpcMethod('MasterManagementService', 'BulkUpload')
// async bulkUpload(data: { entity: string; filename: string; file: Buffer }) {
//   try {
//     const { entity, filename, file } = data;

//     console.log(`Uploading ${filename} for entity ${entity}, size: ${file.length} bytes`);

//     const result = await this.bulkUploadService.handleUpload(entity, file, filename);

//     return {
//       success: true,
//       message: `${result.count} records inserted for ${entity}`,
//       insertedCount: result.count,
//     };
//   } catch (err) {
//     console.error('BulkUpload gRPC error:', err);
//     throw new RpcException({ message: err.message || 'Bulk upload failed' });
//   }
// }

  @GrpcMethod('MasterManagementService', 'CreateKeyValueCategory')
  async createCategory(data: CreateKeyValueCategoryDto) {
    console.log(data, "dataaaaa")
    return this.vehicleService.createCategory(data);
  }

  @GrpcMethod('MasterManagementService', 'ListCategoryKeyValue')
  async listCategoryKeyValue(_: {}) {
    return this.vehicleService.listCategoryKeyValue();
  }

  @GrpcMethod('MasterManagementService', 'GetCategoryKeyValue')
  async getCategoryKeyValue({ id }: { id: string }) {
    const category = await this.vehicleService.getCategoryKeyValue(id);
    return category;
  }
  @GrpcMethod('MasterManagementService', 'ListCategoryValue')
  async listCategoryValue({
    page,
    limit,
    categoryName,
    active,
    createdBy,
    updatedBy,
    deleted,
  }: {
    page: number;
    limit: number;
    categoryName?: string;
    active?: boolean;
    createdBy?: string;
    updatedBy?: string;
    deleted?: boolean;
  }) {
    return this.vehicleService.listCategoryValue(
      page || 1,
      limit || 10,
      { categoryName, active, createdBy, updatedBy, deleted }
    );
  }

  @GrpcMethod('MasterManagementService', 'UpdateCategoryKeyValue')
  async updateCategoryKeyValue(data: { id: string } & UpdateKeyValueCategoryDto) {
    const { id, ...dto } = data;
    return this.vehicleService.updateCategoryKeyValue(id, dto);
  }
  @GrpcMethod('MasterManagementService', 'DeleteCategoryKeyValue')
  deleteCategorykeyValue(data: { id: string }) {
    this.vehicleService.deleteCategorykeyValue(data.id); return {};
  }



  @GrpcMethod('MasterManagementService', 'CreateKeyValueStore')
  async createKeyValueStore(data: CreateKeyValueStoreDto) {
    return this.vehicleService.createKeyValueStore(data);
  }

  @GrpcMethod('MasterManagementService', 'ListKeyValueStore')
  async listKeyValueStore(_: {}) {
    return this.vehicleService.listKeyValueStore();
  }

  @GrpcMethod('MasterManagementService', 'GetKeyValueStore')
  async getKeyValueStore({ id }: { id: string }) {
    const category = await this.vehicleService.getKeyValueStore(id);
    return category;
  }
  @GrpcMethod('MasterManagementService', 'ListKeyValueStorePaginated')
  async listKeyValueStoreAll({
    page,
    limit,
    categoryId,
    keyName,
    active,
    createdBy,
    updatedBy,
    deleted,
  }: {
    page: number;
    limit: number;
    categoryId?: string;
    keyName?: string;
    active?: boolean;
    createdBy?: string;
    updatedBy?: string;
    deleted?: boolean;
  }) {
    return this.vehicleService.listKeyValueStoreAll(page || 1, limit || 10, {
      categoryId,
      keyName,
      active,
      createdBy,
      updatedBy,
      deleted,
    });
  }


  @GrpcMethod('MasterManagementService', 'UpdateKeyValueStore')
  async updateKeyValueStore(data: { id: string } & UpdateKeyValueCategoryDto) {
    const { id, ...dto } = data;
    return this.vehicleService.updateKeyValueStore(id, dto);
  }
  @GrpcMethod('MasterManagementService', 'DeleteKeyValueStore')
  deletekeyValueStore(data: { id: string }) {
    this.vehicleService.deletekeyValueStore(data.id); return {};
  }

  @GrpcMethod('MasterManagementService', 'KeyValueStoreSearch')
  async keyValueStoreSearch({
    page,
    limit,
    search,
  }: {
    page: number;
    limit: number;
    search?: string;
  }) {
    return this.vehicleService.keyValueStoreSearch({
      page: page || 1,
      limit: limit || 10,
      search,
    });
  }

  @GrpcMethod('MasterManagementService', 'CreateGeneralCountry')
  async createGeneralCountry(data: CreateGeneralCountryDto) {
    return this.vehicleService.createGeneralCountry(data);
  }

  @GrpcMethod('MasterManagementService', 'ListCountryAll')
  async listCountryAll(_: {}) {
    return this.vehicleService.listCountryAll();
  }

  @GrpcMethod('MasterManagementService', 'GetGeneralCountry')
  async getCountry({ id }: { id: string }) {
    const country = await this.vehicleService.getCountry(id);
    return country;
  }

  @GrpcMethod('MasterManagementService', 'ListGeneralCountries')
  async listCountry(dto: {
    page: number;
    limit: number;
    name?: string;
    code?: string;
    displayName?: string;
    active?: boolean;
    createdBy?: string;
    updatedBy?: string;
    deleted?: boolean;
  }) {
    return this.vehicleService.listCountry(dto.page || 1, dto.limit || 10, {
      name: dto.name,
      code: dto.code,
      displayName: dto.displayName,
      active: dto.active,
      createdBy: dto.createdBy,
      updatedBy: dto.updatedBy,
      deleted: dto.deleted,
    });
  }


  @GrpcMethod('MasterManagementService', 'UpdateGeneralCountry')
  async updateCountry(data: { id: string } & UpdateGeneralCountryDto) {
    const { id, ...dto } = data;
    return this.vehicleService.updateCountry(id, dto);
  }

  @GrpcMethod('MasterManagementService', 'DeleteGeneralCountry')
  deleteCountry(data: { id: string }) {
    this.vehicleService.deleteCountry(data.id); return {};
  }

  @GrpcMethod('MasterManagementService', 'CountrySearch')
  async countrySearch({
    page,
    limit,
    search,
  }: {
    page: number;
    limit: number;
    search?: string;
  }) {
    return this.vehicleService.countrySearch({
      page: page || 1,
      limit: limit || 10,
      search,
    });
  }

  @GrpcMethod('MasterManagementService', 'CreateGeneralState')
  async createGeneralState(data: CreateGeneralStateDto) {
    return this.vehicleService.createGeneralState(data);
  }

  @GrpcMethod('MasterManagementService', 'GetGeneralState')
  async getState({ id }: { id: string }) {
    const state = await this.vehicleService.getState(id);
    return state;
  }
  @GrpcMethod('MasterManagementService', 'ListStateAll')
  async listStateAll(_: {}) {
    return this.vehicleService.listStateAll();
  }
  @GrpcMethod('MasterManagementService', 'ListGeneralState')
  async listState(dto: {
    page: number;
    limit: number;
    name?: string;
    code?: string;
    displayName?: string;
    active?: boolean;
    createdBy?: string;
    updatedBy?: string;
    deleted?: boolean;
  }) {
    return this.vehicleService.listState(dto.page || 1, dto.limit || 10, {
      name: dto.name,
      code: dto.code,
      displayName: dto.displayName,
      active: dto.active,
      createdBy: dto.createdBy,
      updatedBy: dto.updatedBy,
      deleted: dto.deleted,
    });
  }


  @GrpcMethod('MasterManagementService', 'UpdateGeneralState')
  async updateState(data: { id: string } & UpdateKeyValueStoreDto) {
    const { id, ...dto } = data;
    return this.vehicleService.updateState(id, dto);
  }

  @GrpcMethod('MasterManagementService', 'DeleteGeneralState')
  deleteState(data: { id: string }) {
    this.vehicleService.deleteState(data.id); return {};
  }

  @GrpcMethod('MasterManagementService', 'StateSearch')
  async StateSearch({
    page,
    limit,
    search,
  }: {
    page: number;
    limit: number;
    search?: string;
  }) {
    return this.vehicleService.stateSearch({
      page: page || 1,
      limit: limit || 10,
      search,
    });
  }

  @GrpcMethod('MasterManagementService', 'CreateGeneralDistrict')
  async createGeneraldistrict(data: CreateGeneralDistrictDto) {
    return this.vehicleService.createGeneralDistrict(data);
  }

  @GrpcMethod('MasterManagementService', 'GetGeneralDistrict')
  async getDistrict({ id }: { id: string }) {
    const state = await this.vehicleService.getDistrict(id);
    return state;
  }
  @GrpcMethod('MasterManagementService', 'ListDistrictAll')
  async listDistrictAll(_: {}) {
    return this.vehicleService.listDistrictAll();
  }
  @GrpcMethod('MasterManagementService', 'ListGeneralDistrict')
  async listDistrict(dto: {
    page: number;
    limit: number;
    name?: string;
    displayName?: string;
    active?: boolean;
    createdBy?: string;
    updatedBy?: string;
    deleted?: boolean;
  }) {
    return this.vehicleService.listDistrict(dto.page || 1, dto.limit || 10, {
      name: dto.name,
      displayName: dto.displayName,
      active: dto.active,
      createdBy: dto.createdBy,
      updatedBy: dto.updatedBy,
      deleted: dto.deleted,
    });
  }


  @GrpcMethod('MasterManagementService', 'UpdateGeneralDistrict')
  async updateDistrict(data: { id: string } & UpdateGeneralDistrictDto) {
    const { id, ...dto } = data;
    return this.vehicleService.updateDistrict(id, dto);
  }

  @GrpcMethod('MasterManagementService', 'DeleteGeneralDistrict')
  deleteDistrict(data: { id: string }) {
    this.vehicleService.deleteDistrict(data.id); return {};
  }

  @GrpcMethod('MasterManagementService', 'DistrictSearch')
  async DistrictSearch({
    page,
    limit,
    search,
  }: {
    page: number;
    limit: number;
    search?: string;
  }) {
    return this.vehicleService.districtSearch({
      page: page || 1,
      limit: limit || 10,
      search,
    });
  }



   // ---------------- General Bank ----------------
  @GrpcMethod('MasterManagementService', 'CreateGeneralBank')
  async CreateGeneralBank(data: CreateGeneralBankDto) {
    return this.vehicleService.createGeneralBank(data);
  }

  @GrpcMethod('MasterManagementService', 'GetGeneralBank')
  async getGeneralBank(data: { iplBankId: string }) {
    return this.vehicleService.getGeneralBank(data.iplBankId);
  }

  @GrpcMethod('MasterManagementService', 'UpdateGeneralBank')
  async updateGeneralBank(data: { iplBankId: string } & UpdateBodyTypeDto) {
    return this.vehicleService.updateBank(data);
  }

@GrpcMethod('MasterManagementService', 'ListGeneralBank')
async listGeneralBank(data: { page: number; limit: number }) {
  const page = data.page || 1;
  const limit = data.limit || 10;

  const { items, totalItems } = await this.vehicleService.listGeneralBank(page, limit);

  const totalPages = Math.ceil(totalItems / limit);

  return {
    items,
    totalItems,
    totalPages,
    currentPage: page,
  };
}
  @GrpcMethod('MasterManagementService', 'DeleteGeneralBank')
  async deleteGeneralBank(data: { iplBankId: string }) {
    await this.vehicleService.deleteGeneralBank(data.iplBankId);
    return {};
  }
  @GrpcMethod('MasterManagementService', 'CreateGeneralPincode')
  async createGeneralpincode(data: CreateGeneralPincodeDto) {
    return this.vehicleService.createGeneralPincode(data);
  }

 @GrpcMethod('MasterManagementService', 'GetGeneralPincode')
async getPincode({ id }: { id: string }) {
  const pincode = await this.vehicleService.getPincode(id);

  if (!pincode) {
    return { items: [], total: 0 };
  }

  return {
    items: [pincode], 
    total: 1,
  };
}

  @GrpcMethod('MasterManagementService', 'ListPincodeAll')
  async listPincodeAll(_: {}) {
    return this.vehicleService.listPincodeAll();
  }
  @GrpcMethod('MasterManagementService', 'ListGeneralPincode')
  async listPincode(dto: {
    page: number;
    limit: number;
    cityId?: string;
    districtId?: string;
    stateId?: string;
    countryId?: string;
    code?: string;
    active?: boolean;
    createdBy?: string;
    updatedBy?: string;
    deleted?: boolean;
  }) {
    return this.vehicleService.listPincode(dto.page || 1, dto.limit || 10, {
      cityId: dto.cityId,
      districtId: dto.districtId,
      stateId: dto.stateId,
      countryId: dto.countryId,
      code: dto.code,
      active: dto.active,
      createdBy: dto.createdBy,
      updatedBy: dto.updatedBy,
      deleted: dto.deleted,
    });
  }



  @GrpcMethod('MasterManagementService', 'UpdateGeneralPincode')
  async updatePincode(data: { id: string } & UpdateGeneralPincodeDto) {
    const { id, ...dto } = data;
    return this.vehicleService.updatePincode(id, dto);
  }

  @GrpcMethod('MasterManagementService', 'DeleteGeneralPincode')
  deletePincode(data: { id: string }) {
    this.vehicleService.deletePincode(data.id); return {};
  }

  @GrpcMethod('MasterManagementService', 'PincodeSearch')
  async PincodeSearch({
    page,
    limit,
    search,
  }: {
    page: number;
    limit: number;
    search?: string;
  }) {
    return this.vehicleService.pincodeSearch({
      page: page || 1,
      limit: limit || 10,
      search,
    });
  }


  @GrpcMethod('MasterManagementService', 'CreateGeneralCity')
  async createGeneralCity(data: CreateGeneralCityDto) {
    return this.vehicleService.createGeneralCity(data);
  }

  @GrpcMethod('MasterManagementService', 'GetGeneralCity')
  async getCity({ id }: { id: string }) {
    const state = await this.vehicleService.getCity(id);
    return state;
  }
  @GrpcMethod('MasterManagementService', 'ListCityAll')
  async listCityAll(_: {}) {
    return this.vehicleService.listCityAll();
  }
  @GrpcMethod('MasterManagementService', 'ListGeneralCity')
  async listCity(dto: {
    page: number;
    limit: number;
    name: string;
    active?: boolean;
    createdBy?: string;
    updatedBy?: string;
    deleted?: boolean;
  }) {
    return this.vehicleService.listCity(dto.page || 1, dto.limit || 10, {
      name: dto?.name,
      active: dto.active,
      createdBy: dto.createdBy,
      updatedBy: dto.updatedBy,
      deleted: dto.deleted,
    });
  }



  @GrpcMethod('MasterManagementService', 'UpdateGeneralCity')
  async updateCity(data: { id: string } & UpdateGeneralCityDto) {
    const { id, ...dto } = data;
    return this.vehicleService.updateCity(id, dto);
  }

  @GrpcMethod('MasterManagementService', 'DeleteGeneralCity')
  deleteCity(data: { id: string }) {
    this.vehicleService.deleteCity(data.id); return {};
  }

  @GrpcMethod('MasterManagementService', 'CitySearch')
  async CitySearch({
    page,
    limit,
    search,
  }: {
    page: number;
    limit: number;
    search?: string;
  }) {
    return this.vehicleService.citySearch({
      page: page || 1,
      limit: limit || 10,
      search,
    });
  }

  @GrpcMethod('MasterManagementService', 'CreateRTO')
  async createRTO(data: CreateRTODto) {
    return this.vehicleService.createRTO(data);
  }

  @GrpcMethod('MasterManagementService', 'GetRTO')
  async getRTO({ id }: { id: string }) {
    const rto = await this.vehicleService.getRTO(id);
    return rto;
  }
  @GrpcMethod('MasterManagementService', 'ListRTOAll')
  async listRTOAll(_: {}) {
    return this.vehicleService.listRTOAll();
  }
  @GrpcMethod('MasterManagementService', 'ListRTO')
  async listRTO(dto: {
    page?: number;
    limit?: number;
    displayName?: string;
    cityId?: string;
    districtId?: string;
    stateId?: string;
    rtoRegionId?: string;
    iplRtoRegionId?: string;
    rtoZoneId?: string;
    iplRtoZoneId?: string;
    active?: boolean;
    createdBy?: string;
    updatedBy?: string;
    deleted?: boolean;

  }) {
    return this.vehicleService.listRTO(dto.page || 1, dto.limit || 10, {
      displayName: dto.displayName,
      cityId: dto.cityId,
      districtId: dto.districtId,
      stateId: dto.stateId,
      active: dto.active,
      createdBy: dto.createdBy,
      updatedBy: dto.updatedBy,
      deleted: dto.deleted,
    });
  }

  @GrpcMethod('MasterManagementService', 'UpdateRTO')
  async updateRTO(data: { id: string } & UpdateRTODto) {
    const { id, ...dto } = data;
    return this.vehicleService.updateRTO(id, dto);
  }

  @GrpcMethod('MasterManagementService', 'DeleteRTO')
  deleteRTO(data: { id: string }) {
    this.vehicleService.deleteRTO(data.id); return {};
  }

  @GrpcMethod('MasterManagementService', 'RTOSearch')
  async RTOSearch(dto: {
    page?: number;
    limit?: number;
    search?: string;
  }) {
    return this.vehicleService.RTOSearch({
      page: dto.page || 1,
      limit: dto.limit || 10,
      search: dto.search,
    });
  }


  @GrpcMethod('MasterManagementService', 'CreateGeneralKeyValueCategory')
  async createGeneralKeyValueCategory(data: CreateGeneralKeyValueCategoryDto) {
    return this.vehicleService.createGeneralKeyValueCategory(data);
  }

  @GrpcMethod('MasterManagementService', 'ListGeneralKeyValueCategoryAll')
  async listGeneralKeyValueCategoryAll(_: {}) {
    return this.vehicleService.listGeneralKeyValueCategoryAll();
  }

  @GrpcMethod('MasterManagementService', 'GetGeneralKeyValueCategory')
  async getGeneralKeyValueCategory({ id }: { id: string }) {
    const category = await this.vehicleService.getGeneralKeyValueCategory(id);
    return category;
  }
  @GrpcMethod('MasterManagementService', 'ListGeneralKeyValueCategory')
  async listGeneralKeyValueCategory({
    page,
    limit,
    categoryName,
    active,
    createdBy,
    updatedBy,
    deleted,
  }: {
    page: number;
    limit: number;
    categoryName?: string;
    active?: boolean;
    createdBy?: string;
    updatedBy?: string;
    deleted?: boolean;
  }) {
    return this.vehicleService.listGeneralKeyValueCategory(
      page || 1,
      limit || 10,
      { categoryName, active, createdBy, updatedBy, deleted }
    );
  }

  @GrpcMethod('MasterManagementService', 'UpdateGeneralKeyValueCategory')
  async updateGeneralKeyValueCategory(data: { id: string } & UpdateGeneralKeyValueCategoryDto) {
    const { id, ...dto } = data;
    return this.vehicleService.updateGeneralKeyValueCategory(id, dto);
  }
  @GrpcMethod('MasterManagementService', 'DeleteGeneralKeyValueCategory')
  deleteGeneralkeyValueCategory(data: { id: string }) {
    this.vehicleService.deleteGeneralkeyValueCategory(data.id); return {};
  }



  @GrpcMethod('MasterManagementService', 'CreateGeneralKeyValueStore')
  async createGeneralKeyValueStore(data: CreateGeneralKeyValueStoreDto) {
    return this.vehicleService.createGeneralKeyValueStore(data);
  }

  @GrpcMethod('MasterManagementService', 'ListGeneralKeyValueStore')
  async listGeneralKeyValueStore(_: {}) {
    return this.vehicleService.listGeneralKeyValueStore();
  }

  @GrpcMethod('MasterManagementService', 'GetGeneralKeyValueStore')
  async getGeneralKeyValueStore({ id }: { id: string }) {
    const category = await this.vehicleService.getGeneralKeyValueStore(id);
    return category;
  }
  @GrpcMethod('MasterManagementService', 'ListGeneralKeyValueStoreAll')
  async listGeneralKeyValueStoreAll({
    page,
    limit,
    categoryId,
    keyName,
    active,
    createdBy,
    updatedBy,
    deleted,
  }: {
    page: number;
    limit: number;
    categoryId?: string;
    keyName?: string;
    active?: boolean;
    createdBy?: string;
    updatedBy?: string;
    deleted?: boolean;
  }) {
    return this.vehicleService.listGeneralKeyValueStoreAll(page || 1, limit || 10, {
      categoryId,
      keyName,
      active,
      createdBy,
      updatedBy,
      deleted,
    });
  }


  @GrpcMethod('MasterManagementService', 'UpdateGeneralKeyValueStore')
  async updateGeneralKeyValueStore(data: { id: string } & UpdateGeneralKeyValueStoreDto) {
    const { id, ...dto } = data;
    return this.vehicleService.updateGeneralKeyValueStore(id, dto);
  }
  @GrpcMethod('MasterManagementService', 'DeleteGeneralKeyValueStore')
  deleteGeneralKeyValueStore(data: { id: string }) {
    this.vehicleService.deleteGeneralKeyValueStore(data.id); return {};
  }

  @GrpcMethod('MasterManagementService', 'GeneralKeyValueStoreSearch')
  async GeneralkeyValueStoreSearch({
    page,
    limit,
    search,
  }: {
    page: number;
    limit: number;
    search?: string;
  }) {
    return this.vehicleService.GeneralkeyValueStoreSearch({
      page: page || 1,
      limit: limit || 10,
      search,
    });
  }

  //------------------ Branch + Address ----------------------------------------

@GrpcMethod('MasterManagementService', 'CreateBranch')
async createBranch(dto: any) {
    console.log('gRPC payload:', JSON.stringify(dto));

  const payload = {
    branch: { ...dto.branch },
    address: { ...dto.address },
  };

  const { branch, address } = await this.vehicleService.createBranchWithAddress(payload);

  return {
    branch: {
      branch: { ...branch },
      address: { ...address },
    },
  };
}



  @GrpcMethod('MasterManagementService', 'GetBranch')
  async getBranch(data: { iplBankBranchId: string }) {
    return this.vehicleService.getBranch(data.iplBankBranchId);
  }

  @GrpcMethod('MasterManagementService', 'UpdateBranch')
  async updateBranch(data: { iplBankBranchId: string } & UpdateBranchWithAddressDto) {
    return this.vehicleService.updateBranch(data);
  }

  @GrpcMethod('MasterManagementService', 'ListBranches')
  async listBranch(data: { page: number; limit: number }) {
    const page = data.page || 1;
    const limit = data.limit || 10;
    const { items, totalItems } = await this.vehicleService.listBranch(page, limit);
    const totalPages = Math.ceil(totalItems / limit);

    return { items, totalItems, totalPages, currentPage: page };
  }

  @GrpcMethod('MasterManagementService', 'DeleteBranch')
  async deleteBranch(data: { iplBankBranchId: string }) {
    await this.vehicleService.deleteBranch(data.iplBankBranchId);
    return {};
  }
  


   @GrpcMethod('MasterManagementService', 'CreateGeneralFinancerListMaster')
  async createGeneralFinancerListMaster(data: CreateGeneralFinancerListDto) {
    return this.vehicleService.createGeneralFinancerListMaster(data);
  }

  @GrpcMethod('MasterManagementService', 'ListGeneralFinancerListMasterAll')
  async listGeneralFinancerListMasterAll(_: {}) {
    return this.vehicleService.listGeneralFinancerListMasterAll();
  }

 @GrpcMethod('MasterManagementService', 'GetGeneralFinancerListMaster')
async getGeneralFinancerListMaster({ id }: { id: string }) {
  const financer = await this.vehicleService.getGeneralFinancerListMaster(id);
  return { financer };
}

  @GrpcMethod('MasterManagementService', 'ListGeneralFinancerListMaster')
  async listGeneralFinancerListMaster({
    page,
    limit,
    active,
    createdBy,
    updatedBy,
    deleted,
  }: {
    page: number;
    limit: number;
    active?: boolean;
    createdBy?: string;
    updatedBy?: string;
    deleted?: boolean;
  }) {
    return this.vehicleService.listGeneralFinancerListMaster(page || 1, limit || 10, {
    
      active,
      createdBy,
      updatedBy,
      deleted,
    });
  }


  @GrpcMethod('MasterManagementService', 'UpdateGeneralFinancerListMaster')
  async updateGeneralFinancerListMaster(data: { id: string } & UpdateGeneralKeyValueStoreDto) {
    const { id, ...dto } = data;
    return this.vehicleService.updateGeneralFinancerListMaster(id, dto);
  }
  @GrpcMethod('MasterManagementService', 'DeleteGeneralFinancerListMaster')
  deleteGeneralFinancerListMaster(data: { id: string }) {
    this.vehicleService.deleteGeneralFinancerListMaster(data.id); return {};
  }

  @GrpcMethod('MasterManagementService', 'SearchGeneralFinancerListMaster')
  async GeneralFinancerListMasterSearch({
    page,
    limit,
    search,
  }: {
    page: number;
    limit: number;
    search?: string;
  }) {
    return this.vehicleService.GeneralFinancerListMasterSearch({
      page: page || 1,
      limit: limit || 10,
      search,
    });
  }

  
   @GrpcMethod('MasterManagementService', 'CreateGeneralAddons')
  async createGeneralAddons(data: CreateAddonsDto) {
    return this.vehicleService.createGeneralAddons(data);
  }

  @GrpcMethod('MasterManagementService', 'ListGeneralAddonsAll')
  async listGeneralAddonsAll(_: {}) {
    return this.vehicleService.listGeneralAddonsAll();
  }

@GrpcMethod('MasterManagementService', 'GetGeneralAddons')
async getGeneralAddons({ id }: { id: string }) {
  const addon = await this.vehicleService.getGeneralAddons(id);
  return { addon }; 
}

  @GrpcMethod('MasterManagementService', 'ListGeneralAddons')
  async listGeneralAddons({
    page,
    limit,
    active,
    createdBy,
    updatedBy,
    deleted,
  }: {
    page: number;
    limit: number;
    active?: boolean;
    createdBy?: string;
    updatedBy?: string;
    deleted?: boolean;
  }) {
    return this.vehicleService.listGeneralAddons(page || 1, limit || 10, {
    
      active,
      createdBy,
      updatedBy,
      deleted,
    });
  }


  @GrpcMethod('MasterManagementService', 'UpdateGeneralAddons')
  async updateGeneralAddons(data: { id: string } & UpdateAddonsDto) {
    const { id, ...dto } = data;
    return this.vehicleService.updateGeneralAddons(id, dto);
  }
  @GrpcMethod('MasterManagementService', 'DeleteGeneralAddons')
  deleteGeneralAddons(data: { id: string }) {
    this.vehicleService.deleteGeneralAddons(data.id); return {};
  }

  @GrpcMethod('MasterManagementService', 'SearchGeneralAddons')
  async GeneralAddonsSearch({
    page,
    limit,
    search,
  }: {
    page: number;
    limit: number;
    search?: string;
  }) {
    return this.vehicleService.GeneralAddonsSearch({
      page: page || 1,
      limit: limit || 10,
      search,
    });
  }

}


