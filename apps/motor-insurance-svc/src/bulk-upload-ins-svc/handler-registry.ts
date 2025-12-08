import * as Handlers from './bulk-upload.handlers';
import { BulkUploadHandler } from './handlers.types';

export const HANDLER_REGISTRY: Record<string, BulkUploadHandler> = {
  // Geographic
  createInsurerCountry: Handlers.createInsurerCountry,
  createInsurerState: Handlers.createInsurerState,
  createInsurerDistrict: Handlers.createInsurerDistrict,
  createInsurerCity: Handlers.createInsurerCity,
  createInsurerPinCode: Handlers.createInsurerPinCode,
  createInsurerRTO: Handlers.createInsurerRTO,

  // Banking
  createInsurerBank: Handlers.createInsurerBank,
  createInsurerBankBranch: Handlers.createInsurerBankBranch,

  // Vehicle
  createInsurerBodyType: Handlers.createInsurerBodyType,
  createInsurerBodyStyle: Handlers.createVehBodyStyle, 
  createInsurerMake: Handlers.createInsurerMake, 
  createInsurerModel: Handlers.createInsurerModel,
  createInsurerVariant: Handlers.createInsurerVariant,

  // Insurance Products
  createInsurerAddon: Handlers.createInsurerAddon,
  createInsurerCoverage: Handlers.createInsurerCoverage,
  createInsurerDiscount: Handlers.createInsurerDiscount,

  // Others
  createInsurerFinancer: Handlers.createInsurerFinancer,
  createInsurerPrevInsurer: Handlers.createInsurerPrevInsurer,
  createInsurerKVCategory: Handlers.createInsurerKVCategory,
  createInsurerKVStore: Handlers.createInsurerKVStore,
};