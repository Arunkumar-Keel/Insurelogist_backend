import * as Handlers from './bulk-upload.handlers';
import { BulkUploadHandler } from './handlers.types';

export const HANDLER_REGISTRY: Record<string, BulkUploadHandler> = {
  createInsurerCountry: Handlers.createInsurerCountry,
  createInsurerState: Handlers.createInsurerState,
  createInsurerDistrict: Handlers.createInsurerDistrict,
  createInsurerCity: Handlers.createInsurerCity,
  createInsurerPinCode: Handlers.createInsurerPinCode,
  createInsurerRTO: Handlers.createInsurerRTO,
  createInsurerAddon: Handlers.createInsurerAddon,
  createInsurerCoverage: Handlers.createInsurerCoverage,
  createInsurerDiscount: Handlers.createInsurerDiscount,
  createInsurerBank : Handlers.createInsurerBank,
  createInsurerBankBranch : Handlers.createInsurerBankBranch,
  createVehBodyStyle : Handlers.createVehBodyStyle,
  createInsurerBodyType : Handlers.createInsurerBodyType,
  createInsurerFinancer : Handlers.createInsurerFinancer,
  createInsurerPrevInsurer : Handlers.createInsurerPrevInsurer,
  createInsurerKVCategory : Handlers.createInsurerKVCategory,
};