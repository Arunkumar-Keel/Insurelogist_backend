import { BulkUploadConfig } from '@app/shared/interfaces/configs-handler.interface';

export const BULK_UPLOAD_CONFIG: BulkUploadConfig = {
  'insurer-bank': {
    table: 'motorBodyStyle',
    requiredFields: ['iplInsurerId', 'iplBankId', 'insurerBankId', 'name'],
  },
  'body-types': {
    table: 'motorBodyType',
    requiredFields: ['iplBodyTypeId', 'name'],
  },
  'insurer-country': {
    table: 'insurerCountry',
    requiredFields: ['iplInsurerId', 'iplCountryId', 'insurerCountryId', 'name', 'code'],
    handler: 'createInsurerCountry',

  },
   'insurer-state': {
    table: 'insurerState',
    requiredFields: [
      'iplInsurerId',
      'iplStateId',
      'insurerCountryId',
      'countryId',
      'insurerStateId',
      'name',
      'code',
    ],
    handler: 'createInsurerState', 
  },
  'insurer-district': {
    table: 'insurerDistrict',
    requiredFields: [
      'iplInsurerId',
      'iplDistrictId',
      'insurerStateId',
      'stateId',
      'insurerDistrictId',
      'name'
    ],
    
    handler: 'createInsurerDistrict',
  },
  'insurer-city': {
    table: 'insurerCity',
    requiredFields: [
      'iplInsurerId',
      'iplCityId',
      'insurerDistrictId',
      'districtId',
      'insurerCityId',
      'name',
    ],
    
    handler: 'createInsurerCity',
  },
'insurer-pincode': {
    table: 'insurerPinCode',
    requiredFields: [
      'iplInsurerId',
      'iplPincodeId',
      'insurerCityId',
      'cityId',
      'insurerDistrictId',
      'districtId',
      'insurerStateId',
      'stateId',
      'insurerCountryId',
      'countryId',
      'pinCode',
    ],
    
    handler: 'createInsurerPinCode',
  },
  'insurer-make': {
    table: 'insurerPinCode',
    requiredFields: [
      'iplInsurerId',
      'iplMakeId',
      'insurerMakeId',
      'name',
    ],
    
    handler: 'createInsurerPinCode',
  },
  'insurer-rto': {
  table: 'insurerRto',
  requiredFields: [
    'iplInsurerId',
    'iplRtoId',
    'insurerRtoId',
    'rtoCode',
    'rtoName',
    'rtoRegionId',
    'insurerZoneId',
    'insurerRtoRegionId',
    'rtoZoneId',
    'insurerCityId',
    'cityId',
    'insurerDistrictId',
    'districtId',
    'insurerStateId',
    'stateId',
  ],
  handler: 'createInsurerRTO', 
},
'insurer-addon': {
  table: 'insurerAddon',
  requiredFields: ['insurerAddon.gInsurerId', 'insurerAddon.gAddonId', 'insurerAddon.name', 'insurerAddon.code', 'insurerAddon.gProductId', 'insurerAddon.gPolicyTypeId'],
  handler: 'createInsurerAddons',
},
'insurer-coverage': {
  table: 'insurerCoverage',
  requiredFields: [
    'iplCoverageId',
    'iplInsurerId',
    'name',
    'insCoverageId',
    'iplCoverageTypeId',
  ],
  handler: 'createInsurerCoverage',
},

 'insurer-discount': {
    table: 'insurerDiscount',
    requiredFields: [
      'iplInsurerId',
      'iplDiscountId',
      'name',
      'insDiscountId',
    ],
    handler: 'createInsurerDiscount',
  },

};
